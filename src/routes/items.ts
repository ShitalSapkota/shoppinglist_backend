import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ShoppingList } from '../models/ShoppingItem';

const router = Router();

const isValidObjectId = (id: string): boolean => mongoose.Types.ObjectId.isValid(id);

type ItemInput = {
  name?: unknown;
  quantity?: unknown;
  checked?: unknown;
  notes?: unknown;
};

type ListInput = {
  title?: unknown;
  items?: unknown;
  notes?: unknown;
  isArchived?: unknown;
};

const normalizeText = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

const normalizeItem = (item: ItemInput) => ({
  name: normalizeText(item.name),
  quantity: typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 1,
  checked: typeof item.checked === 'boolean' ? item.checked : false,
  notes: normalizeText(item.notes),
});

const normalizeItems = (items: unknown) => {
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .map((item) => normalizeItem(item as ItemInput))
    .filter((item) => item.name.length > 0);
};

const parseIsArchivedQuery = (value: unknown): boolean | undefined => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
};

const sendInternalError = (res: Response, message: string, err: unknown) => {
  console.error(message, err);
  res.status(500).json({ error: message });
};

router.post('/', async (req: Request, res: Response) => {
  try {
    const { title, items, notes, isArchived } = req.body as ListInput;

    const normalizedTitle = normalizeText(title);

    if (!normalizedTitle) {
      return res.status(400).json({ error: 'title is required' });
    }

    const list = await ShoppingList.create({
      title: normalizedTitle,
      items: normalizeItems(items),
      notes: normalizeText(notes),
      isArchived: typeof isArchived === 'boolean' ? isArchived : false,
    });

    res.status(201).json(list);
  } catch (err) {
    sendInternalError(res, 'Failed to create list', err);
  }
});

router.get('/', async (req: Request, res: Response) => {
  try {
    const { isArchived } = req.query;
    const filter: Record<string, unknown> = {};

    const archivedQuery = parseIsArchivedQuery(isArchived);

    if (typeof archivedQuery === 'boolean') {
      filter.isArchived = archivedQuery;
    }

    const lists = await ShoppingList.find(filter).sort({ updatedAt: -1 });
    res.json(lists);
  } catch (err) {
    sendInternalError(res, 'Failed to fetch lists', err);
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid list id' });
    }

    const list = await ShoppingList.findById(id);

    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    res.json(list);
  } catch (err) {
    sendInternalError(res, 'Failed to fetch list', err);
  }
});

router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid list id' });
    }

    const { title, items, notes, isArchived } = req.body as ListInput;

    const updatePayload: Record<string, unknown> = {};

    const normalizedTitle = normalizeText(title);

    if (normalizedTitle) updatePayload.title = normalizedTitle;
    if (typeof notes === 'string') updatePayload.notes = normalizeText(notes);
    if (typeof isArchived === 'boolean') updatePayload.isArchived = isArchived;

    if (Array.isArray(items)) {
      updatePayload.items = normalizeItems(items);
    }

    const list = await ShoppingList.findByIdAndUpdate(
      id,
      updatePayload,
      { new: true, runValidators: true }
    );

    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    res.json(list);
  } catch (err) {
    sendInternalError(res, 'Failed to update list', err);
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id ?? '').trim();

    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid list id' });
    }

    const list = await ShoppingList.findOneAndDelete({ _id: id });

    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    res.status(200).json({ message: 'List deleted successfully', id });
  } catch (err) {
    sendInternalError(res, 'Failed to delete list', err);
  }
});

export default router;