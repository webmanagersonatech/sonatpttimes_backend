import mongoose, { Document, Schema } from 'mongoose';

export interface IBirthdayWish extends Document {
  name: string;
  department: string;
  date: string; // birthday date as YYYY-MM-DD
  cakePhoto?: string; // optional - added by the admin after the celebration
}

const BirthdayWishSchema = new Schema<IBirthdayWish>(
  {
    name: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    date: { type: String, required: true, index: true },
    cakePhoto: { type: String, default: '' },
  },
  {
    timestamps: true,
    toJSON: { versionKey: false },
  }
);

const BirthdayWish = mongoose.model<IBirthdayWish>('BirthdayWish', BirthdayWishSchema);
export default BirthdayWish;
