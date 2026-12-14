import AppError from "./AppError";

const parseId = (value: string | string[] | undefined) => {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, "Invalid id");
  }

  return id;
};

export default parseId;
