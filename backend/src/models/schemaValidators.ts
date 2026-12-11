/**
 * Shared Mongoose field validator ensuring numeric fields store exact integers.
 */
export const integerFieldValidator = {
  validator: (value: number): boolean => Number.isInteger(value),
  message: '{PATH} must be an integer',
};
