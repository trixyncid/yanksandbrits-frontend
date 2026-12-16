import { z } from 'zod'

export const userFormSchema = z.object({
  pin: z
    .string()
    .trim()
    .min(1, 'PIN is required.')
    .max(4, 'PIN must be 1–4 digits.')
    .regex(/^\d{1,4}$/, 'PIN must be 1–4 digits.'),
  email: z.email('Enter a valid email address.'),
  fullName: z.string().trim().min(2, 'Full name is required.'),
  initial: z
    .string()
    .trim()
    .max(2, 'Initial must be at most 2 characters.'),
  gender: z.enum(['male', 'female']),
  birthPlace: z.string().trim().max(20, 'Birth place is too long.'),
  birthDate: z.string(),
  address: z.string().trim(),
  mobilePhone: z.string().trim(),
  homePhone: z.string().trim(),
  otherPhone: z.string().trim(),
  isActive: z.boolean(),
  staffTypes: z.array(z.enum(['English', 'Mandarin', 'IT', 'Accounting'])),
  isTrainer: z.boolean(),
  employmentType: z.enum(['', 'FT', 'PT', 'FL']),
  workingDaysPerWeek: z.enum(['', '5', '6']),
  branchId: z.string().trim().min(1, 'Branch is required.'),
  paidLeave: z
    .string()
    .trim()
    .regex(/^\d+$/, 'Paid leave must be a number.'),
  resignDate: z.string(),
  groupIds: z.array(z.string()),
})
