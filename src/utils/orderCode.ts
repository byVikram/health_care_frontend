/** A lab, medicine or home-care order's id as the patient reads it: the id itself ("7K3Q-9M2X-4D8R"); an older order's UUID is shortened. */
export const orderCode = (id: string) => (id.length === 36 ? `KH-${id.slice(0, 8).toUpperCase()}` : id)
