import { excludeItems } from "../../../config/constants.js";
import Topup from "../modelsXschema/topup.js";

const getTopups = async () => {
  return await Topup.find({}, excludeItems).lean();
};

const addTopup = async (data) => {
  return await Topup.create(data);
};

const updateTopup = async (data) => {
  const id = data.id;
  const update = {
    status: data.status,
    mikrotikTopupDate: data.mikrotikTopupDate,
    uptimeLimitBeforeTopup: data.uptimeLimitBeforeTopup,
    uptimeLimitAfterTopup: data.uptimeLimitAfterTopup
  }
  return await Topup.findByIdAndUpdate(id, update, { new: true }).lean();
};

const getActiveTopup = async () => {
  return await Topup.findOne({ status: "active" }).sort({
    createdAt: -1,
  });
};

export { addTopup, getActiveTopup, getTopups, updateTopup };
