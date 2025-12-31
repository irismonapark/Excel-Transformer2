import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import * as XLSX from "xlsx";
import ExcelJS from "exceljs";

const upload = multer({ storage: multer.memoryStorage() });

function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr || timeStr === "null" || timeStr === "undefined") return 0;
  const parts = timeStr.split(":");
  if (parts.length < 2) return 0;
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  return hours * 60 + minutes;
}

function formatTimeKorean(timeStr: string): string {
  if (!timeStr || timeStr === "null" || timeStr === "undefined") return "";
  const parts = timeStr.split(":");
  if (parts.length < 2) return "";
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  return `${hours}시${minutes.toString().padStart(2, "0")}분`;
}

function calculateWorkHours(checkIn: string, checkOut: string): number {
  const inMinutes = parseTimeToMinutes(checkIn);
  const outMinutes = parseTimeToMinutes(checkOut);
  if (inMinutes === 0 || outMinutes === 0) return 0;
  const totalMinutes = outMinutes - inMinutes - 60;
  return Math.max(0, totalMinutes / 60);
}

function getOvertimeStatus(workHours: number): "미달" | "기본" | "연장" | null {
  if (workHours === 0) return null;
  if (workHours < 8) return "미달";
  if (workHours < 9) return "기본";
  return "연장";
}

function getOvertimeHours(workHours: number): number {
  if (workHours <= 8) return 0;
  return Math.round((workHours - 8) * 2) / 2;
}

function extractName(fullName: string): { name: string; gender: string } {
  const match = fullName.match(/^([^(]+)\(([남여])\)/);
  if (match) {
    return { name: match[1].trim(), gender: match[2] === "남" ? "남자" : "여자" };
  }
  return { name: fullName, gender: "" };
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function getKoreanDayName(date: Date): string {
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return days[date.getDay()];
}

const headerStyle: Partial<ExcelJS.Style> = {
  font: { name: "맑은 고딕", size: 10, bold: true },
  alignment: { horizontal: "center", vertical: "middle" },
  fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2EFDA" } },
  border: {
    top: { style: "thin", color: { argb: "FF000000" } },
    left: { style: "thin", color: { argb: "FF000000" } },
    bottom: { style: "thin", color: { argb: "FF000000" } },
    right: { style: "thin", color: { argb: "FF000000" } },
  },
};

const dataStyle: Partial<ExcelJS.Style> = {
  font: { name: "맑은 고딕", size: 9 },
  alignment: { horizontal: "center", vertical: "middle" },
  border: {
    top: { style: "thin", color: { argb: "FF000000" } },
    left: { style: "thin", color: { argb: "FF000000" } },
    bottom: { style: "thin", color: { argb: "FF000000" } },
    right: { style: "thin", color: { argb: "FF000000" } },
  },
};

const dayNameStyle: Partial<ExcelJS.Style> = {
  font: { name: "맑은 고딕", size: 9 },
  alignment: { horizontal: "center", vertical: "middle" },
  border: {
    top: { style: "thin", color: { argb: "FF000000" } },
    left: { style: "thin", color: { argb: "FF000000" } },
    bottom: { style: "thin", color: { argb: "FF000000" } },
    right: { style: "thin", color: { argb: "FF000000" } },
  },
};

const exitStatusStyle: Partial<ExcelJS.Style> = {
  font: { name: "맑은 고딕", size: 9 },
  alignment: { horizontal: "center", vertical: "middle" },
  fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FFD9D9D9" } },
  border: {
    top: { style: "thin", color: { argb: "FF000000" } },
    left: { style: "thin", color: { argb: "FF000000" } },
    bottom: { style: "medium", color: { argb: "FF000000" } },
    right: { style: "thin", color: { argb: "FF000000" } },
  },
};

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.post("/api/convert", upload.single("file"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "파일이 업로드되지 않았습니다" });
      }

      const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const data: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });

      if (data.length < 2) {
        return res.status(400).json({ error: "유효한 데이터가 없습니다" });
      }

      const attendanceMap = new Map<string, Map<number, { checkIn: string; checkOut: string; exitStatus: string }>>();
      const personGenders = new Map<string, string>();
      let year = 2025;
      let month = 12;

      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        if (!row || row.length < 7) continue;

        const dateStr = String(row[0] || "");
        const fullName = String(row[2] || "");
        const checkIn = String(row[5] || "");
        const checkOut = String(row[6] || "");
        const exitStatus = String(row[8] || "");

        if (!dateStr || !fullName) continue;

        const dateParts = dateStr.split("-");
        if (dateParts.length >= 3) {
          year = parseInt(dateParts[0], 10);
          month = parseInt(dateParts[1], 10);
          const day = parseInt(dateParts[2], 10);

          const { name, gender } = extractName(fullName);
          personGenders.set(name, gender);

          if (!attendanceMap.has(name)) {
            attendanceMap.set(name, new Map());
          }
          attendanceMap.get(name)!.set(day, { checkIn, checkOut, exitStatus });
        }
      }

      const daysInMonth = getDaysInMonth(year, month);
      const outputWorkbook = new ExcelJS.Workbook();
      const outputSheet = outputWorkbook.addWorksheet("Sheet1");

      outputSheet.getColumn(1).width = 8;
      outputSheet.getColumn(2).width = 12;
      outputSheet.getColumn(3).width = 10;
      for (let d = 1; d <= daysInMonth; d++) {
        outputSheet.getColumn(3 + d).width = 10;
      }
      outputSheet.getColumn(4 + daysInMonth).width = 8;

      const headerRow1 = outputSheet.getRow(1);
      headerRow1.getCell(1).value = "직급";
      headerRow1.getCell(2).value = "성명";
      headerRow1.getCell(3).value = "구분";
      
      for (let d = 1; d <= daysInMonth; d++) {
        headerRow1.getCell(3 + d).value = `${month}/${d}`;
      }
      headerRow1.getCell(4 + daysInMonth).value = "합계";

      const headerRow2 = outputSheet.getRow(2);
      headerRow2.getCell(1).value = null;
      headerRow2.getCell(2).value = null;
      headerRow2.getCell(3).value = null;
      
      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, month - 1, d);
        const dayName = getKoreanDayName(date);
        headerRow2.getCell(3 + d).value = dayName;
        
        if (dayName === "토") {
          headerRow2.getCell(3 + d).font = { name: "맑은 고딕", size: 9, color: { argb: "FF0000FF" } };
        } else if (dayName === "일") {
          headerRow2.getCell(3 + d).font = { name: "맑은 고딕", size: 9, color: { argb: "FFFF0000" } };
        }
      }

      for (let c = 1; c <= 4 + daysInMonth; c++) {
        headerRow1.getCell(c).style = { ...headerStyle } as ExcelJS.Style;
        headerRow2.getCell(c).style = { ...dayNameStyle } as ExcelJS.Style;
        
        if (c > 3 && c <= 3 + daysInMonth) {
          const date = new Date(year, month - 1, c - 3);
          const dayName = getKoreanDayName(date);
          if (dayName === "토") {
            headerRow2.getCell(c).font = { name: "맑은 고딕", size: 9, color: { argb: "FF0000FF" } };
          } else if (dayName === "일") {
            headerRow2.getCell(c).font = { name: "맑은 고딕", size: 9, color: { argb: "FFFF0000" } };
          }
        }
      }

      outputSheet.mergeCells(1, 1, 2, 1);
      outputSheet.mergeCells(1, 2, 2, 2);
      outputSheet.mergeCells(1, 3, 2, 3);
      outputSheet.mergeCells(1, 4 + daysInMonth, 2, 4 + daysInMonth);

      const sortedPersons = Array.from(attendanceMap.keys()).sort();
      let currentRow = 3;

      for (const personName of sortedPersons) {
        const personData = attendanceMap.get(personName)!;
        const gender = personGenders.get(personName) || "";

        const baseRow = outputSheet.getRow(currentRow);
        const overtimeStatusRow = outputSheet.getRow(currentRow + 1);
        const checkInRow = outputSheet.getRow(currentRow + 2);
        const checkOutRow = outputSheet.getRow(currentRow + 3);
        const exitStatusRow = outputSheet.getRow(currentRow + 4);

        baseRow.getCell(1).value = gender;
        baseRow.getCell(2).value = personName;
        baseRow.getCell(3).value = "기본";
        overtimeStatusRow.getCell(3).value = "연장유무";
        checkInRow.getCell(3).value = "출근";
        checkOutRow.getCell(3).value = "퇴근";
        exitStatusRow.getCell(3).value = "퇴근판정";

        let totalBaseHours = 0;

        for (let d = 1; d <= daysInMonth; d++) {
          const dayData = personData.get(d);
          const colIdx = 3 + d;
          
          if (dayData) {
            const workHours = calculateWorkHours(dayData.checkIn, dayData.checkOut);
            const status = getOvertimeStatus(workHours);

            if (status === "기본" || status === "연장") {
              baseRow.getCell(colIdx).value = 8.0;
              totalBaseHours += 8;
            } else if (status === "미달") {
              const actualHours = Math.floor(workHours);
              if (actualHours > 0) {
                baseRow.getCell(colIdx).value = actualHours + 0.0;
                totalBaseHours += actualHours;
              }
            }

            if (status) {
              overtimeStatusRow.getCell(colIdx).value = status;
            }

            checkInRow.getCell(colIdx).value = formatTimeKorean(dayData.checkIn);
            checkOutRow.getCell(colIdx).value = formatTimeKorean(dayData.checkOut);
            
            if (dayData.exitStatus && dayData.exitStatus !== "undefined" && dayData.exitStatus !== "null") {
              exitStatusRow.getCell(colIdx).value = dayData.exitStatus;
            }
          }
        }

        baseRow.getCell(4 + daysInMonth).value = totalBaseHours + 0.0;

        for (let c = 1; c <= 4 + daysInMonth; c++) {
          baseRow.getCell(c).style = { ...dataStyle } as ExcelJS.Style;
          overtimeStatusRow.getCell(c).style = { ...dataStyle } as ExcelJS.Style;
          checkInRow.getCell(c).style = { ...dataStyle } as ExcelJS.Style;
          checkOutRow.getCell(c).style = { ...dataStyle } as ExcelJS.Style;
          exitStatusRow.getCell(c).style = { ...exitStatusStyle } as ExcelJS.Style;
        }

        outputSheet.mergeCells(currentRow, 1, currentRow + 4, 1);
        outputSheet.mergeCells(currentRow, 2, currentRow + 4, 2);

        currentRow += 5;
      }

      headerRow1.height = 20;
      headerRow2.height = 18;

      const buffer = await outputWorkbook.xlsx.writeBuffer();
      const base64Buffer = Buffer.from(buffer).toString("base64");

      const filename = `${year}-${month.toString().padStart(2, "0")}-한결근태.xlsx`;

      res.json({
        success: true,
        filename,
        buffer: base64Buffer,
      });
    } catch (error) {
      console.error("Conversion error:", error);
      res.status(500).json({
        error: error instanceof Error ? error.message : "변환 중 오류가 발생했습니다",
      });
    }
  });

  return httpServer;
}
