// src/utils/siguienteId.js
// Los _id de este proyecto son numéricos (1, 2, 3...) y no ObjectId,
// así que al insertar hay que calcular el siguiente número.
async function siguienteId(Modelo) {
  const ultimo = await Modelo.findOne().sort({ _id: -1 }).select('_id').lean();
  return ultimo ? ultimo._id + 1 : 1;
}

module.exports = siguienteId;
