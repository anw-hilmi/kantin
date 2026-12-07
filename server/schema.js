import Joi from "joi";

export const transactionSchema = Joi.object({
  tanggal: Joi.date().iso().required(),
  barang: Joi.string().trim().min(1).max(100).required(),
  jenis: Joi.string().valid("masuk", "keluar").required(),
  nilai: Joi.string()
    .pattern(/^\d{3,20}$/)
    .required()
    .messages({
      "string.pattern.base":
        "Nilai harus berupa angka minimal 3 digit dan maksimal 20 digit",
    }),
  keterangan: Joi.string().trim().max(255).allow("", null).optional(),
});

export const idSchema = Joi.string().uuid().required();
