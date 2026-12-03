import mongoose, { Document, Schema } from 'mongoose';

export interface IWorkAnniversary extends Document {
  name: string;
  department: string;
  date: string; // anniversary date as YYYY-MM-DD
  years?: number; // optional: years completed, e.g. 5
  photo?: string; // optional - celebration photo, can be added later
}

const WorkAnniversarySchema = new Schema<IWorkAnniversary>(
  {
    name: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    date: { type: String, required: true, index: true },
    years: { type: Number, min: 1, max: 60 },
    photo: { type: String, default: '' },
  },
  {
    timestamps: true,
    toJSON: { versionKey: false },
  }
);

const WorkAnniversary = mongoose.model<IWorkAnniversary>('WorkAnniversary', WorkAnniversarySchema);
export default WorkAnniversary;
