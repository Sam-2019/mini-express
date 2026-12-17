import { excludeItems } from "../../../config/constants.js";
import Topup from "../modelsXschema/topup.js";

const getTopups = async () => {
  return await Topup.find({}, excludeItems).lean();
};

const addTopup = async (data) => {
  return await Topup.create(data);
};

const updateTopup = async (data) => {
  return await Topup.create(data);
};

const getActiveTopup = async () => {
  return await Topup.findOne({ status: "active" }).sort({
    createdAt: -1,
  });
};

export { addTopup, getActiveTopup, getTopups, updateTopup };
