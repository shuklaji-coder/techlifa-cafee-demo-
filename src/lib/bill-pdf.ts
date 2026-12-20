import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { CafeConfig, CafeOrder } from "@/types/cafe";
import { buildUpiDeepLink } from "@/lib/format";

function pdfMoney(amount: number, currencySymbol: string): string {
  // jsPDF built-in fonts do not include the ₹ Unicode glyph, so use "Rs." for INR PDFs.
  const prefix = currencySymbol === "₹" ? "Rs." : currencySymbol;
  return `${prefix} ${Math.round(amount).toLocaleString("en-IN")}`;
}

function pdfMoneyExact(amount: number, currencySymbol: string): string {
  const prefix = currencySymbol === "₹" ? "Rs." : currencySymbol;
  return `${prefix} ${amount.toFixed(2)}`;
}

export async function generateOrderBillPdf(
  cafe: CafeConfig,
  order: CafeOrder
): Promise<void> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  // ---------- 1. Luxury Espresso Header Banner ----------
  doc.setFillColor(18, 13, 10); // #120D0A
  doc.rect(0, 0, pageWidth, 48, "F");

  // Antique gold accent rule
  doc.setFillColor(212, 168, 87); // #D4A857
  doc.rect(0, 48, pageWidth, 1.4, "F");

  // Eyebrow: TECHLIFA PRESENTS
  doc.setTextColor(212, 168, 87);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("TECHLIFA PRESENTS", margin, 14);

  // Cafe Name (editorial serif)
  doc.setTextColor(245, 237, 226);
  doc.setFont("times", "bold");
  doc.setFontSize(24);
  doc.text(cafe.name, margin, 25);

  // Tagline & Address
  doc.setTextColor(185, 169, 152);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  if (cafe.tagline) {
    doc.text(cafe.tagline, margin, 32);
  }
  if (cafe.address) {
    doc.text(cafe.address, margin, 38.5);
  }

  // Right-side Invoice Badge
  doc.setTextColor(212, 168, 87);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("TAX INVOICE", pageWidth - margin, 15, { align: "right" });

  doc.setTextColor(245, 237, 226);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(`#${order.orderNumber}`, pageWidth - margin, 24, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(212, 168, 87);
  const tableLabel =
    order.tableNumber === "Dine-In"
      ? "Dine-In"
      : `Table ${order.tableNumber}`;
  doc.text(tableLabel, pageWidth - margin, 31.5, {
    align: "right",
  });

  // ---------- 2. Order Metadata Card ----------
  let y = 58;
  doc.setFillColor(248, 243, 236); // #F8F3EC
  doc.setDrawColor(223, 211, 195);
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, "FD");

  const formattedDate = new Date(order.createdAt).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(125, 108, 92);
  doc.text("GUEST NAME", margin + 5, y + 7.5);
  doc.text("DATE & TIME", margin + 58, y + 7.5);
  doc.text("PAYMENT MODE", margin + 115, y + 7.5);
  doc.text("STATUS", margin + 155, y + 7.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(32, 23, 17);
  doc.text(order.customerName || "Guest", margin + 5, y + 15.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(formattedDate, margin + 58, y + 15.5);
  doc.text(
    order.paymentMethod === "upi" ? "Pay Online (UPI)" : "Pay at Counter",
    margin + 115,
    y + 15.5
  );
  doc.setFont("helvetica", "bold");
  doc.setTextColor(158, 100, 36);
  doc.text(order.status.toUpperCase(), margin + 155, y + 15.5);

  // ---------- 3. Line Items Table ----------
  y += 32;

  const drawTableHeader = (topY: number) => {
    doc.setFillColor(238, 229, 216);
    doc.rect(margin, topY, contentWidth, 9, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(58, 43, 32);
    doc.text("#", margin + 3, topY + 6);
    doc.text("ITEM DESCRIPTION", margin + 14, topY + 6);
    doc.text("QTY", margin + 116, topY + 6, { align: "center" });
    doc.text("RATE", margin + 144, topY + 6, { align: "right" });
    doc.text("AMOUNT", pageWidth - margin - 3, topY + 6, { align: "right" });
    return topY + 11;
  };

  y = drawTableHeader(y);

  order.items.forEach((item, idx) => {
    const details = [
      item.sizeName,
      ...(item.addonNames || []),
      item.note ? `Note: ${item.note}` : null,
    ]
      .filter(Boolean)
      .join(" | ");

    const wrappedDetails = details
      ? doc.splitTextToSize(details, 92)
      : ([] as string[]);
    const rowHeight = Math.max(10, 8 + wrappedDetails.length * 4.2);

    if (y + rowHeight > pageHeight - 75) {
      doc.addPage();
      y = drawTableHeader(18);
    }

    if (idx % 2 === 1) {
      doc.setFillColor(251, 248, 243);
      doc.rect(margin, y - 2, contentWidth, rowHeight, "F");
    }

    // Index
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(120, 104, 90);
    doc.text(String(idx + 1), margin + 3, y + 3.5);

    // Veg / Non-Veg dot indicator
    if (item.isVeg) {
      doc.setFillColor(27, 138, 75);
    } else {
      doc.setFillColor(200, 62, 55);
    }
    doc.circle(margin + 15.5, y + 2.3, 1.4, "F");

    // Item name
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(32, 23, 17);
    doc.text(item.name, margin + 20, y + 3.5);

    // Details
    if (wrappedDetails.length > 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(115, 100, 88);
      doc.text(wrappedDetails, margin + 20, y + 8);
    }

    // Qty, Rate, Amount
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(32, 23, 17);
    doc.text(String(item.quantity), margin + 116, y + 3.5, { align: "center" });
    doc.text(pdfMoney(item.unitPrice, cafe.currencySymbol), margin + 144, y + 3.5, {
      align: "right",
    });

    doc.setFont("helvetica", "bold");
    doc.text(
      pdfMoney(item.lineTotal, cafe.currencySymbol),
      pageWidth - margin - 3,
      y + 3.5,
      { align: "right" }
    );

    // Subtle divider line
    doc.setDrawColor(235, 226, 214);
    doc.line(margin, y + rowHeight - 2, pageWidth - margin, y + rowHeight - 2);
    y += rowHeight;
  });

  // ---------- 4. UPI QR Code + Totals & GST Summary ----------
  if (y + 62 > pageHeight - 24) {
    doc.addPage();
    y = 20;
  } else {
    y += 8;
  }

  const summaryStartY = y;

  // Left side: UPI Payment QR Box
  if (cafe.upiId) {
    try {
      const upiLink = buildUpiDeepLink(cafe, order.orderNumber, order.total);
      const qrDataUrl = await QRCode.toDataURL(upiLink, {
        width: 240,
        margin: 1,
        color: { dark: "#120D0A", light: "#FFFFFF" },
      });

      doc.setFillColor(248, 243, 236);
      doc.setDrawColor(223, 211, 195);
      doc.roundedRect(margin, summaryStartY, 64, 46, 3, 3, "FD");
      doc.addImage(qrDataUrl, "PNG", margin + 5, summaryStartY + 5, 28, 28);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(32, 23, 17);
      doc.text("Scan & Pay via UPI", margin + 36, summaryStartY + 12);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(115, 100, 88);
      doc.text(cafe.upiId, margin + 36, summaryStartY + 18);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(158, 100, 36);
      doc.text(
        pdfMoney(order.total, cafe.currencySymbol),
        margin + 36,
        summaryStartY + 24
      );
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      doc.setTextColor(125, 108, 92);
      doc.text("GPay / PhonePe / Paytm", margin + 5, summaryStartY + 41);
    } catch {
      // Skip QR if generation fails
    }
  }

  // Right side: Bill Totals Card
  const boxX = margin + 74;
  const boxW = contentWidth - 74;
  const cgst = Math.round((order.gstAmount / 2) * 100) / 100;
  const sgst = Math.round((order.gstAmount - cgst) * 100) / 100;
  const halfGst = (cafe.gstPercent / 2).toFixed(1);

  doc.setFillColor(250, 247, 242);
  doc.setDrawColor(223, 211, 195);
  doc.roundedRect(boxX, summaryStartY, boxW, 46, 3, 3, "FD");

  let ty = summaryStartY + 8;
  const leftTextX = boxX + 5;
  const rightTextX = boxX + boxW - 5;

  const drawTotalRow = (
    label: string,
    val: string,
    color: [number, number, number] = [95, 80, 68],
    bold = false
  ) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(label, leftTextX, ty);
    doc.text(val, rightTextX, ty, { align: "right" });
    ty += 6.5;
  };

  drawTotalRow("Item Subtotal", pdfMoney(order.subtotal, cafe.currencySymbol));

  if (order.discount > 0) {
    drawTotalRow(
      `Discount${order.couponCode ? ` (${order.couponCode})` : ""}`,
      `- ${pdfMoney(order.discount, cafe.currencySymbol)}`,
      [27, 138, 75],
      true
    );
  }

  drawTotalRow(
    `CGST (${halfGst}%)`,
    pdfMoneyExact(cgst, cafe.currencySymbol),
    [120, 104, 90]
  );
  drawTotalRow(
    `SGST (${halfGst}%)`,
    pdfMoneyExact(sgst, cafe.currencySymbol),
    [120, 104, 90]
  );

  // Grand Total Highlight Band
  const grandY = summaryStartY + 34;
  doc.setFillColor(18, 13, 10);
  doc.roundedRect(boxX, grandY, boxW, 12, 2, 2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(212, 168, 87);
  doc.text("GRAND TOTAL", leftTextX, grandY + 7.8);

  doc.setTextColor(245, 237, 226);
  doc.setFontSize(11.5);
  doc.text(pdfMoney(order.total, cafe.currencySymbol), rightTextX, grandY + 7.8, {
    align: "right",
  });

  // ---------- 5. Footer ----------
  const footerY = pageHeight - 16;
  doc.setDrawColor(212, 168, 87);
  doc.setLineWidth(0.4);
  doc.line(margin, footerY - 6, pageWidth - margin, footerY - 6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(158, 100, 36);
  doc.text(
    `TECHLIFA PRESENTS · ${cafe.name.toUpperCase()}`,
    pageWidth / 2,
    footerY,
    { align: "center" }
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(130, 115, 102);
  doc.text(
    "Thank you for dining with us! Digitally generated table bill.",
    pageWidth / 2,
    footerY + 4.5,
    { align: "center" }
  );

  doc.save(`${cafe.slug}-bill-${order.orderNumber}.pdf`);
}
