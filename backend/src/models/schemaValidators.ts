/**
 * Shared Mongoose field validator ensuring numeric fields store exact integers.
 */
export const integerFieldValidator = {
  validator: (value: number): boolean => Number.isSafeInteger(value),
  message: '{PATH} must be a safe integer',
};
