import mongoose, { Document, Schema } from 'mongoose';

export interface IBirthdayBash extends Document {
  title: string;
  department: string;
  date: string; // YYYY-MM-DD
  circularFile: string;
}

const BirthdayBashSchema = new Schema<IBirthdayBash>(
  {
    title: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    date: { type: String, required: true, index: true },
    circularFile: { type: String, required: true },
  },
  {
    timestamps: true,
    toJSON: { versionKey: false },
  }
);

const BirthdayBash = mongoose.model<IBirthdayBash>('BirthdayBash', BirthdayBashSchema);
export default BirthdayBash;
