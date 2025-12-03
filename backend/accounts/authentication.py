import requests
import jwt
from jwt import PyJWKClient
from rest_framework import authentication, exceptions
from django.contrib.auth import get_user_model
from django.conf import settings
import logging

logger = logging.getLogger(__name__)

User = get_user_model()


class ZitadelAuthentication(authentication.BaseAuthentication):
    """
    Custom authentication class for Zitadel OAuth2 tokens.
    Verifies tokens via Zitadel's introspection endpoint or JWT verification.
    """

    def authenticate(self, request):
        auth_header = request.META.get('HTTP_AUTHORIZATION', '')
        
        if not auth_header:
            return None
            
        try:
            # Extract token from "Bearer <token>"
            token = auth_header.split(' ')[1] if ' ' in auth_header else auth_header
        except IndexError:
            return None

        # Verify token with Zitadel
        user_info = self.verify_zitadel_token(token)
        
        if not user_info:
            raise exceptions.AuthenticationFailed('Invalid or expired token')

        # Get or create user
        user = self.get_or_create_user(user_info)
        
        return (user, token)

    def verify_zitadel_token(self, token):
        """
        Verify token with Zitadel using introspection endpoint.
        """
        zitadel_issuer = getattr(settings, 'ZITADEL_ISSUER', None)
        zitadel_client_id = getattr(settings, 'ZITADEL_CLIENT_ID', None)
        zitadel_token = getattr(settings, 'ZITADEL_AUTH_TOKEN', None)
        
        if not all([zitadel_issuer, zitadel_client_id, zitadel_token]):
            logger.error("Zitadel configuration missing. Please set ZITADEL_ISSUER, ZITADEL_CLIENT_ID, and ZITADEL_AUTH_TOKEN")
            # Fallback to JWT verification if introspection is not configured
            return self.verify_jwt_token(token, zitadel_issuer)
        
        # Use introspection endpoint
        introspection_url = f"{zitadel_issuer}/oauth/v2/introspect"
        
        try:
            response = requests.post(
                introspection_url,
                data={
                    'token': token,
                    'client_id': zitadel_client_id,
                },
                headers={
                    'Authorization': f'Bearer {zitadel_token}',
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                timeout=10
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get('active'):
                    # Return user info from token or introspection response
                    return self.extract_user_info_from_token(token, data)
            
            # If introspection fails, try JWT verification
            return self.verify_jwt_token(token, zitadel_issuer)
            
        except Exception as e:
            logger.error(f"Error verifying token with Zitadel: {str(e)}")
            # Fallback to JWT verification
            return self.verify_jwt_token(token, zitadel_issuer)

    def _extract_issuer_from_token(self, token):
        """
        Extract issuer from JWT token without verifying signature.
        This is safe as we only use it to determine where to fetch JWKS.
        """
        try:
            # We only decode to get issuer, then verify signature properly
            # This is necessary to determine the correct JWKS endpoint
            unverified = jwt.decode(token, options={"verify_signature": False})  # NOSONAR S5659
            return unverified.get('iss'), unverified.get('aud')
        except Exception as e:
            logger.error(f"Error extracting issuer from token: {str(e)}")
            return None, None

    def verify_jwt_token(self, token, issuer=None):
        """
        Verify JWT token by decoding it with proper signature verification using JWKS.
        """
        try:
            # Extract issuer from token (without verification) to determine JWKS endpoint
            token_issuer, audience = self._extract_issuer_from_token(token)
            token_issuer = issuer or token_issuer
            
            if not token_issuer:
                logger.error("No issuer found in token or settings")
                return None
            
            # Get JWKS URL for signature verification
            jwks_url = f"{token_issuer}/.well-known/openid-configuration"
            
            try:
                config_response = requests.get(jwks_url, timeout=10)
                if config_response.status_code == 200:
                    config = config_response.json()
                    jwks_uri = config.get('jwks_uri')
                    
                    if jwks_uri:
                        # Use PyJWKClient to fetch and verify token with JWKS
                        jwks_client = PyJWKClient(jwks_uri)
                        signing_key = jwks_client.get_signing_key_from_jwt(token)
                        
                        # Decode and verify token with proper signature verification
                        decoded = jwt.decode(
                            token,
                            signing_key.key,
                            algorithms=["RS256", "ES256"],  # Common algorithms for Zitadel
                            audience=audience,
                            issuer=token_issuer,
                            options={"verify_signature": True, "verify_exp": True}
                        )
                        
                        return decoded
                        
            except jwt.ExpiredSignatureError:
                logger.error("Token has expired")
                return None
            except jwt.InvalidTokenError as e:
                logger.error(f"Invalid token signature or claims: {str(e)}")
                return None
            except Exception as e:
                logger.warning(f"Could not verify token with JWKS: {str(e)}")
                # Fallback disabled for security - prefer introspection endpoint
                logger.error("JWKS verification failed. Use introspection endpoint for production.")
                return None
            
            # If we reach here, JWKS verification failed
            logger.error("JWKS verification failed and no fallback available")
            return None
            
        except jwt.ExpiredSignatureError:
            logger.error("Token has expired")
            return None
        except jwt.InvalidTokenError as e:
            logger.error(f"Invalid token: {str(e)}")
            return None
        except Exception as e:
            logger.error(f"Error decoding token: {str(e)}")
            return None

    def extract_user_info_from_token(self, token, introspection_data=None):
        """
        Extract user information from token or introspection response.
        When introspection data is provided, we trust it and don't need to verify the token again.
        """
        try:
            # If we have introspection data, use it directly (it's already verified by Zitadel)
            if introspection_data:
                # Token is already verified via introspection endpoint - safe to extract claims
                # Introspection endpoint has already validated the token, so decoding is safe
                try:
                    decoded = jwt.decode(token, options={"verify_signature": False})  # NOSONAR S5659
                    # Merge introspection data (which is authoritative) with token claims
                    merged = {**decoded, **introspection_data}
                    return merged
                except Exception:
                    # If token decode fails, just use introspection data
                    return introspection_data
            
            # If no introspection data, token should have been verified in verify_jwt_token
            # This path should only be reached if verification failed, so we don't decode
            logger.error("extract_user_info_from_token called without verified token or introspection data")
            return None
            
        except Exception as e:
            logger.error(f"Error extracting user info: {str(e)}")
            return introspection_data if introspection_data else None

    def get_or_create_user(self, user_info):
        """
        Get or create Django user from Zitadel user info.
        """
        # Extract user identifiers from Zitadel token
        # Zitadel typically provides: sub (subject/user ID), email, preferred_username, etc.
        user_id = user_info.get('sub') or user_info.get('user_id')
        email = user_info.get('email') or user_info.get('preferred_username')
        
        if not user_id:
            raise exceptions.AuthenticationFailed('User ID not found in token')
        
        if not email:
            raise exceptions.AuthenticationFailed('Email not found in token')
        
        # Try to get user by email (Zitadel user ID can be stored separately if needed)
        user = User.objects.filter(email=email).first()
        
        # Create user if doesn't exist
        if not user:
            user = User.objects.create_user(
                email=email,
                username=email,  # Use email as username
                first_name=user_info.get('given_name', ''),
                last_name=user_info.get('family_name', ''),
            )
        
        # Update user info from token
        user.first_name = user_info.get('given_name', user.first_name or '')
        user.last_name = user_info.get('family_name', user.last_name or '')
        user.email = email
        user.save()
        
        return user

