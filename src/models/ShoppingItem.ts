import mongoose, { Document, Schema } from 'mongoose';

export interface IListItem {
  name: string;
  quantity: number;
  checked: boolean;
  notes?: string;
}

export interface IShoppingList extends Document {
  title: string;
  items: IListItem[];
  notes?: string;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ListItemSchema = new Schema<IListItem>(
  {
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    checked: { type: Boolean, required: true, default: false },
    notes: { type: String, default: '' },
  },
  { _id: false }
);

const ShoppingListSchema = new Schema<IShoppingList>(
  {
    title: { type: String, required: true, trim: true },
    items: { type: [ListItemSchema], required: true, default: [] },
    notes: { type: String, default: '' },
    isArchived: { type: Boolean, required: true, default: false, index: true },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      virtuals: true,
    },
  }
);

export const ShoppingList = mongoose.model<IShoppingList>('ShoppingList', ShoppingListSchema, 'list');