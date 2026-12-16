import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas-pro';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const A4_RENDER_WIDTH_PX = 794; // 210mm @ 96dpi
const A4_RENDER_HEIGHT_PX = 1123; // 297mm @ 96dpi
const PAGE_MARGIN_PX = 36;

/**
 * Computes clean Y break points in CSS pixels so multi-page PDF exports
 * break between [data-pdf-block="true"] elements rather than cutting text mid-line.
 */
function computeSmartPageSlices(container: HTMLElement, totalHeightPx: number): { startY: number; heightY: number }[] {
  const usablePageHeight = A4_RENDER_HEIGHT_PX - PAGE_MARGIN_PX * 2;
  const containerRect = container.getBoundingClientRect();
  const blocks = Array.from(container.querySelectorAll<HTMLElement>('[data-pdf-block="true"]'))
    .map((el) => {
      const rect = el.getBoundingClientRect();
      const top = rect.top - containerRect.top;
      const bottom = rect.bottom - containerRect.top;
      return { top, bottom, height: bottom - top };
    })
    .filter((b) => b.height > 0)
    .sort((a, b) => a.top - b.top);

  if (totalHeightPx <= A4_RENDER_HEIGHT_PX) {
    return [{ startY: 0, heightY: totalHeightPx }];
  }

  const slices: { startY: number; heightY: number }[] = [];
  let cursorY = 0;

  while (cursorY < totalHeightPx - 4) {
    const maxEnd = cursorY + usablePageHeight;
    if (maxEnd >= totalHeightPx) {
      slices.push({ startY: cursorY, heightY: totalHeightPx - cursorY });
      break;
    }

    // Find any block that crosses maxEnd
    const crossingBlock = blocks.find((b) => b.top > cursorY + 24 && b.top < maxEnd && b.bottom > maxEnd);
    let breakY = maxEnd;
    if (crossingBlock && crossingBlock.height < usablePageHeight * 0.85) {
      breakY = Math.max(cursorY + 100, Math.floor(crossingBlock.top) - 6);
    }

    slices.push({ startY: cursorY, heightY: breakY - cursorY });
    cursorY = breakY;
  }

  return slices;
}

/**
 * Exports a rendered DOM element (sized to A4 width) into a crisp multi-page A4 PDF file.
 */
export async function exportElementToA4Pdf(sourceElement: HTMLElement, fileName: string): Promise<void> {
  // Clone into an off-screen container at exact A4 width so viewport zoom never distorts PDF layout
  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.style.width = `${A4_RENDER_WIDTH_PX}px`;
  wrapper.style.backgroundColor = '#ffffff';
  wrapper.style.zIndex = '-1';

  const clone = sourceElement.cloneNode(true) as HTMLElement;
  clone.style.width = `${A4_RENDER_WIDTH_PX}px`;
  clone.style.maxWidth = `${A4_RENDER_WIDTH_PX}px`;
  clone.style.minHeight = `${A4_RENDER_HEIGHT_PX}px`;
  clone.style.transform = 'none';
  clone.style.boxShadow = 'none';
  clone.style.borderRadius = '0';
  wrapper.appendChild(clone);
  document.body.appendChild(wrapper);

  try {
    // Allow layout & fonts to settle
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    await new Promise((r) => setTimeout(r, 80));

    const totalHeightPx = Math.max(clone.scrollHeight, A4_RENDER_HEIGHT_PX);
    const slices = computeSmartPageSlices(clone, totalHeightPx);

    const scale = 2;
    const fullCanvas = await html2canvas(clone, {
      scale,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: A4_RENDER_WIDTH_PX,
      height: totalHeightPx,
      windowWidth: A4_RENDER_WIDTH_PX,
      logging: false,
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const isFirstPageFullFlush = slices.length === 1;
    const marginTopMm = isFirstPageFullFlush ? 0 : (PAGE_MARGIN_PX / A4_RENDER_WIDTH_PX) * A4_WIDTH_MM;

    slices.forEach((slice, index) => {
      if (index > 0) {
        pdf.addPage('a4', 'portrait');
      }

      const srcY = Math.round(slice.startY * scale);
      const srcH = Math.max(1, Math.round(slice.heightY * scale));

      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = fullCanvas.width;
      pageCanvas.height = srcH;
      const ctx = pageCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(
          fullCanvas,
          0,
          srcY,
          fullCanvas.width,
          srcH,
          0,
          0,
          fullCanvas.width,
          srcH
        );
      }

      const imgData = pageCanvas.toDataURL('image/jpeg', 0.96);
      const renderHeightMm = (slice.heightY / A4_RENDER_WIDTH_PX) * A4_WIDTH_MM;
      const yOffsetMm = index === 0 ? 0 : marginTopMm;
      const clampedHeightMm = Math.min(renderHeightMm, A4_HEIGHT_MM - yOffsetMm);

      pdf.addImage(imgData, 'JPEG', 0, yOffsetMm, A4_WIDTH_MM, clampedHeightMm, undefined, 'FAST');
    });

    const safeFileName = fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`;
    pdf.save(safeFileName);
  } finally {
    wrapper.remove();
  }
}
