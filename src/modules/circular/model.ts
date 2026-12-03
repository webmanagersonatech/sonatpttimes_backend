import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IAttachment {
  _id: Types.ObjectId;
  filename: string;
  createdAt: Date;
}

export interface ICircular extends Document {
  circularId: string; // e.g. TPT/CIRCULAR/2026-2027/12
  title: string;
  department: string;
  date: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  circularFile: string;
  attachments: Types.DocumentArray<IAttachment>;
}

// Replaces the old MySQL `circular_attachments` table
const AttachmentSchema = new Schema<IAttachment>(
  { filename: { type: String, required: true } },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const CircularSchema = new Schema<ICircular>(
  {
    circularId: { type: String, unique: true, sparse: true },
    title: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    date: { type: String, required: true, index: true },
    endDate: { type: String, required: true, index: true },
    circularFile: { type: String, required: true },
    attachments: { type: [AttachmentSchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: { versionKey: false },
  }
);

const Circular = mongoose.model<ICircular>('Circular', CircularSchema);
export default Circular;
