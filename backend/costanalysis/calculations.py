import json
import logging
import os
from .models import Simulation, General, PlantPerformance, Tariffs, WaterSystem, StorageDispensing, Site, DirectCAPEX, IndirectOwner, FixedOPEX, Result

logger = logging.getLogger('costanalysis')

def normalize_dict(data):
    """
    Normalize incoming dicts/lists into flat dictionaries.
    - Lowercase keys
    - Remove spaces and special characters
    """
    if isinstance(data, list):
        return {item["name"].replace(" ", "").replace("&", "").replace("-", "").lower(): item for item in data if "name" in item}
    elif isinstance(data, dict):
        normalized = {}
        for k, v in data.items():
            clean_key = str(k).replace(" ", "").replace("&", "").replace("-", "").replace("(", "").replace(")", "").replace("%", "").lower()
            normalized[clean_key] = v
        return normalized
    return {}

def load_formulas_config():
    """Load formulas configuration from JSON file"""
    try:
        current_dir = os.path.dirname(os.path.abspath(__file__))
        formulas_path = os.path.join(current_dir, 'formulas.json')
        
        with open(formulas_path, 'r') as f:
            formulas_config = json.load(f)
        
        logger.info("✅ CostAnalysis formulas configuration loaded successfully!")
        return formulas_config
    except Exception as e:
        logger.error(f"❌ Error loading CostAnalysis formulas configuration: {e}")
        return None

def _convert_string_value(key: str, value: str):
    """Convert string value to appropriate numeric type, preserving currency strings"""
    if key == 'currency':
        return value
    try:
        float_val = float(value)
        return int(float_val) if float_val.is_integer() else float_val
    except (ValueError, TypeError):
        return 0

def _normalize_input_value(key: str, value):
    """Normalize input value to context format"""
    if value is None:
        return 0
    if isinstance(value, str):
        return _convert_string_value(key, value)
    return value

def _prepare_eval_context(formulas_config, cost_input):
    """Prepare evaluation context with constants and input data"""
    context = {}
    
    # Add constants
    if 'constants' in formulas_config:
        context.update(formulas_config['constants'])
    
    # Add input data with fallback to 0 and convert strings to numbers
    for key, value in cost_input.items():
        context[key] = _normalize_input_value(key, value)
    
    # Add built-in functions
    context.update({
        'max': max,
        'min': min,
        'abs': abs,
        'round': round,
        'pow': pow,
        'sum': sum
    })
    
    return context

def _evaluate_variables(context, formulas_config):
    """Evaluate individual variables that don't depend on other formulas"""
    variables = {}
    
    for var_name, formula in formulas_config.get('formulas', {}).items():
        if var_name in ['land_purchase', 'type3_cylinder_storage', 'type4_cylinder_storage']:
            try:
                result = eval(formula, {"__builtins__": {}}, context)
                variables[var_name] = result
                context[var_name] = result
                logger.debug(f"✅ {var_name}: {result}")
            except Exception as e:
                logger.error(f"❌ Error evaluating {var_name}: {e}")
                variables[var_name] = 0
                context[var_name] = 0
    
    return variables

def _evaluate_dictionary_formula(formula_name, formula, context):
    """Evaluate a single formula and return the result"""
    try:
        result = eval(formula, {"__builtins__": {}}, context)
        logger.debug(f"✅ {formula_name}: {result}")
        return result
    except Exception as e:
        logger.error(f"❌ Error evaluating {formula_name}: {e}")
        return 0

def evaluate_formula(formula_name, context, formulas_config):
    """Evaluate a single formula with proper error handling"""
    formulas = formulas_config.get('formulas', {})
    
    if formula_name not in formulas:
        logger.warning(f"⚠️ Formula '{formula_name}' not found in configuration")
        return 0
    
    formula = formulas[formula_name]
    return _evaluate_dictionary_formula(formula_name, formula, context)

def _prepare_context(cost_input, formulas_config):
    """Prepare context for formula evaluation"""
    context = _prepare_eval_context(formulas_config, cost_input)
    
    # Evaluate initial variables
    _evaluate_variables(context, formulas_config)
    
    return context

def _store_formula_result(formula_name, result, context):
    """Store formula result in context for use by subsequent formulas"""
    context[formula_name] = result
    logger.debug(f"📊 Stored {formula_name}: {result}")

def _extract_cost_results(context):
    """Extract final cost analysis results from context"""
    return {
        'direct_capex': context.get('direct_capex', 0),
        'indirect_owner': context.get('indirect_owner', 0),
        'total_capex': context.get('total_capex', 0),
        'fixed_opex': context.get('fixed_opex', 0),
        'variable_cost': context.get('variable_cost', 0),
        'variable_opex': context.get('variable_opex', 0),
        'total_opex': context.get('fixed_opex', 0) + context.get('variable_opex', 0),
        'applied_capacity': context.get('applied_capacity', 0),
        'annual_hydrogen': context.get('annual_hydrogen', 0),
        'capital_recovery_factor': context.get('capital_recovery_factor', 0),
        'annualized_capex': context.get('annualized_capex', 0),
        'lcoh': context.get('lcoh', 0),
        'currency': context.get('currency', 'USD')  # Include currency in results
    }

def calculate_cost_results(cost_input):
    """
    Calculate all cost analysis results using JSON-based formulas.
    """
    formulas_config = load_formulas_config()
    if not formulas_config:
        logger.error("❌ Failed to load formulas configuration")
        return None
    
    logger.info("🧪 Starting CostAnalysis calculations with detailed logging:")
    logger.info("=" * 80)
    
    # Log input data
    logger.info("📊 INPUT DATA:")
    for key, value in cost_input.items():
        logger.info(f"  {key}: {value}")
    logger.info("=" * 80)
    
    # Prepare context
    context = _prepare_context(cost_input, formulas_config)
    
    # Log initial context
    logger.info("🔧 INITIAL CONTEXT:")
    for key, value in context.items():
        if key not in ['max', 'min', 'abs', 'round', 'pow', 'sum']:  # Skip built-in functions
            logger.info(f"  {key}: {value}")
    logger.info("=" * 80)
    
    # Evaluate formulas in order
    calculation_order = formulas_config.get('calculation_order', [])
    logger.info("📈 CALCULATION STEPS:")
    
    for i, formula_name in enumerate(calculation_order, 1):
        if formula_name in ['land_purchase', 'type3_cylinder_storage', 'type4_cylinder_storage']:
            # These are already evaluated in _evaluate_variables
            logger.info(f"Step {i:2d}: {formula_name} (already calculated): {context.get(formula_name, 0)}")
            continue
            
        # Get the formula expression
        formula_expr = formulas_config.get('formulas', {}).get(formula_name, '')
        logger.info(f"Step {i:2d}: {formula_name}")
        logger.info(f"  Formula: {formula_expr}")
        
        result = evaluate_formula(formula_name, context, formulas_config)
        _store_formula_result(formula_name, result, context)
        
        logger.info(f"  Result: {result}")
        logger.info("-" * 40)
    
    # Extract final results
    results = _extract_cost_results(context)
    
    logger.info("=" * 80)
    logger.info("📋 FINAL RESULTS:")
    for key, value in results.items():
        logger.info(f"  {key}: {value}")
    logger.info("=" * 80)
    logger.info("✅ CostAnalysis calculations completed successfully!")
    return results

def save_cost_results(simulation, cost_input):
    """
    Calculate and save cost analysis results to database.
    """
    try:
        # Calculate results
        results = calculate_cost_results(cost_input)
        if not results:
            logger.error("❌ Failed to calculate cost results")
            return False
        
        # Create or update Result model
        result, created = Result.objects.get_or_create(
            simulation=simulation,
            defaults={
                'applied_capacity': results['applied_capacity'],
                'annual_hydrogen': results['annual_hydrogen'],
                'total_capex': results['total_capex'],
                'annualized_capex': results['annualized_capex'],
                'fixed_opex': results['fixed_opex'],
                'variable_cost': results['variable_cost'],
                'lcoh': results['lcoh'],
                'capital_recovery_factor': results['capital_recovery_factor'],
                'currency': results['currency'],
            }
        )
        
        if not created:
            # Update existing result
            result.applied_capacity = results['applied_capacity']
            result.annual_hydrogen = results['annual_hydrogen']
            result.total_capex = results['total_capex']
            result.annualized_capex = results['annualized_capex']
            result.fixed_opex = results['fixed_opex']
            result.variable_cost = results['variable_cost']
            result.lcoh = results['lcoh']
            result.capital_recovery_factor = results['capital_recovery_factor']
            result.currency = results['currency']
            result.save()
        
        logger.info("✅ Cost analysis results saved successfully!")
        return True
        
    except Exception as e:
        logger.error(f"❌ Error saving cost analysis results: {e}")
        return False