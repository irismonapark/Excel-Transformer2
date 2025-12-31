import { z } from "zod";

export const attendanceRecordSchema = z.object({
  date: z.string(),
  organization: z.string(),
  name: z.string(),
  workGroup: z.string(),
  schedule: z.string(),
  checkIn: z.string(),
  checkOut: z.string(),
  checkInStatus: z.string(),
  checkOutStatus: z.string(),
  lateTime: z.string(),
  earlyArrivalTime: z.string(),
  overtimeWork: z.string(),
  nightWork: z.string(),
  holidayWork: z.string(),
  actualWorkTime: z.string(),
  totalWorkTime: z.string(),
  normalWorkTime: z.string(),
});

export type AttendanceRecord = z.infer<typeof attendanceRecordSchema>;

export interface PersonDayData {
  checkIn: string | null;
  checkOut: string | null;
  workHours: number;
  overtimeStatus: "미달" | "기본" | "연장" | null;
  overtimeHours: number;
}

export interface PersonAttendance {
  name: string;
  gender: string;
  dailyData: Map<number, PersonDayData>;
}

export interface ConversionResult {
  success: boolean;
  filename: string;
  buffer?: string;
  error?: string;
}

export const users = null;
export const insertUserSchema = z.object({
  username: z.string(),
  password: z.string(),
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = { id: string; username: string; password: string };
