import jsPDF from "jspdf";
import html2canvas from "html2canvas";

interface PDFOptions {
  filename?: string;
  orientation?: "portrait" | "landscape";
  format?: "a4" | "letter";
  scale?: number;
  includeGraphs?: boolean;
  graphElementIds?: string[];
  hideToggles?: boolean;
}

/**
 * Adds main content to PDF with pagination
 */
function addMainContentToPDF(
  pdf: jsPDF,
  mainCanvas: HTMLCanvasElement,
  contentWidth: number,
  contentHeight: number,
  margin: number
): number {
  const mainImgHeight = (mainCanvas.height * contentWidth) / mainCanvas.width;
  let yPosition = margin;
  let remainingHeight = mainImgHeight;
  let sourceY = 0;

  while (remainingHeight > 0) {
    if (yPosition > margin) {
      pdf.addPage();
      yPosition = margin;
    }

    const heightToAdd = Math.min(remainingHeight, contentHeight);
    const sourceHeight = (heightToAdd / mainImgHeight) * mainCanvas.height;

    const pageCanvas = document.createElement("canvas");
    pageCanvas.width = mainCanvas.width;
    pageCanvas.height = sourceHeight;
    const ctx = pageCanvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(mainCanvas, 0, sourceY, mainCanvas.width, sourceHeight, 0, 0, mainCanvas.width, sourceHeight);
      const pageImgData = pageCanvas.toDataURL("image/png", 1);
      pdf.addImage(pageImgData, "PNG", margin, yPosition, contentWidth, heightToAdd);
    }

    yPosition += heightToAdd;
    sourceY += sourceHeight;
    remainingHeight -= heightToAdd;
  }

  return yPosition;
}

/**
 * Hides toggle controls in the cloned document
 */
function hideToggleControls(clonedMain: HTMLElement): void {
  // Find all labels that contain toggle checkboxes (based on the structure in reports)
  const allLabels = clonedMain.querySelectorAll('label');
  for (const label of allLabels) {
    const labelEl = label as HTMLElement;
    // Check if this label contains a toggle checkbox with aria-label containing "Toggle"
    const toggleInput = labelEl.querySelector('input[type="checkbox"][aria-label*="Toggle"], input[type="checkbox"][aria-label*="toggle"]');
    if (toggleInput) {
      // Hide the entire label (which contains the toggle and text)
      labelEl.style.display = "none";
    }
  }
  
  // Also check for flex containers that might wrap toggles
  const flexContainers = clonedMain.querySelectorAll('div.flex.justify-end');
  for (const container of flexContainers) {
    const containerEl = container as HTMLElement;
    // Check if this container has a toggle checkbox
    const hasToggle = containerEl.querySelector('input[type="checkbox"][aria-label*="Toggle"], input[type="checkbox"][aria-label*="toggle"]');
    if (hasToggle) {
      containerEl.style.display = "none";
    }
  }
}

/**
 * Adds graphs to PDF
 */
async function addGraphsToPDF(
  pdf: jsPDF,
  graphElementIds: string[],
  contentWidth: number,
  pageHeight: number,
  margin: number,
  scale: number,
  startYPosition: number
): Promise<number> {
  let yPosition = startYPosition;

  for (const graphId of graphElementIds) {
    const graphElement = document.getElementById(graphId);
    if (!graphElement?.offsetParent) {
      continue;
    }

    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      const graphCanvas = await html2canvas(graphElement, {
        scale,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      const graphImgHeight = (graphCanvas.height * contentWidth) / graphCanvas.width;
      const graphImgData = graphCanvas.toDataURL("image/png", 1);

      if (yPosition + graphImgHeight > pageHeight - margin) {
        pdf.addPage();
        yPosition = margin;
      }

      pdf.addImage(graphImgData, "PNG", margin, yPosition, contentWidth, graphImgHeight);
      yPosition += graphImgHeight + 20;
    } catch (error) {
      console.warn(`Failed to capture graph element "${graphId}":`, error);
    }
  }

  return yPosition;
}

/**
 * Downloads a report as PDF, optionally including graphs
 * @param mainElementId - ID of the main content element to capture
 * @param options - PDF generation options
 */
export async function downloadReportAsPDF(
  mainElementId: string,
  options: PDFOptions = {}
): Promise<void> {
  const {
    filename = "report.pdf",
    orientation = "portrait",
    format = "a4",
    scale = 2,
    includeGraphs = true,
    graphElementIds = [],
    hideToggles = false,
  } = options;

  const mainElement = document.getElementById(mainElementId);
  if (!mainElement) {
    console.error(`Element with ID "${mainElementId}" not found`);
    return;
  }

  const previousDarkMode = document.documentElement.classList.contains("dark");
  if (previousDarkMode) {
    document.documentElement.classList.remove("dark");
  }

  try {
    // Wait a bit for any animations or rendering to complete
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Capture main content
    const mainCanvas = await html2canvas(mainElement, {
      scale,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
      onclone: (clonedDoc) => {
        const clonedMain = clonedDoc.getElementById(mainElementId);
        if (!clonedMain) return;

        // Hide toggle controls if requested
        if (hideToggles) {
          hideToggleControls(clonedMain);
        }

        // Hide any elements explicitly marked for exclusion
        const hideForPdf = clonedMain.querySelectorAll('[data-hide-in-pdf="true"]');
        for (const el of hideForPdf) {
          (el as HTMLElement).style.display = "none";
        }

        // Ensure all graphs are visible in the cloned document (only if they're already rendered)
        if (includeGraphs) {
          // Make sure all chart containers are visible (they should already be if toggles are on)
          const chartContainers = clonedMain.querySelectorAll('[class*="recharts"], [id*="chart"]');
          for (const chart of chartContainers) {
            (chart as HTMLElement).style.visibility = "visible";
            (chart as HTMLElement).style.display = "block";
          }
        }
      },
    });

    const pdf = new jsPDF({
      orientation,
      unit: "pt",
      format,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 40;
    const contentWidth = pageWidth - 2 * margin;
    const contentHeight = pageHeight - 2 * margin;

    // Add main content with pagination
    let yPosition = addMainContentToPDF(pdf, mainCanvas, contentWidth, contentHeight, margin);

    // Add graphs if requested
    if (includeGraphs && graphElementIds.length > 0) {
      await addGraphsToPDF(
        pdf,
        graphElementIds,
        contentWidth,
        pageHeight,
        margin,
        scale,
        yPosition
      );
    }

    pdf.save(filename);
  } catch (error) {
    console.error("Error generating PDF:", error);
    alert("Failed to generate PDF. Please try again.");
  } finally {
    if (previousDarkMode) {
      document.documentElement.classList.add("dark");
    }
  }
}

/**
 * Simplified version for backward compatibility
 */
export function downloadReportAsPDFSimple(elementId: string, filename = "report.pdf"): void {
  downloadReportAsPDF(elementId, { filename });
}