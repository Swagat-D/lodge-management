import mongoose, { type Model, type Schema } from "mongoose";

/**
 * Register a Mongoose model once. In development, hot reload re-runs model files with a fresh
 * schema while Mongoose still holds the old model; reusing it would keep stale fields and enum
 * values (for example a new audit action failing validation). So outside production a changed
 * schema replaces the cached model.
 */
export function defineModel<T>(name: string, schema: Schema<T>): Model<T> {
  const existing = mongoose.models[name] as Model<T> | undefined;
  if (existing) {
    if (process.env.NODE_ENV === "production" || existing.schema === schema) return existing;
    mongoose.deleteModel(name);
  }
  return mongoose.model<T>(name, schema);
}
