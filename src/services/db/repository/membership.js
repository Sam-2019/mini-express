import Membership from "../modelsXschema/membership.js";
import { excludeItems, registration } from "../../../config/constants.js";

const getMemberships = async () => {
  return await Membership.find({}, excludeItems).lean();
};

const getMember = async (data) => {
  const userName = data?.userName;
  return await Membership.find(
    {
      "credentials.userName": userName,
    },
    excludeItems,
  ).lean();
};

const addMembership = async (data) => {
  return await Membership.create(data);
};

const updateMembership = async (data) => {
  const id = data.id;
  const update = {
    mktID: data.mktID,
    profileCreated: data.profileCreated,
    registrationType: data.registrationType
  }
  return await Membership.findByIdAndUpdate(id, update, { new: true }).lean();
};

const getActiveMember = async () => {
  return await Membership.findOne({ status: "active" }).lean();
};

const getDisabledMember = async () => {
  return await Membership.findOne({ status: "diasbled" }).lean();
};

const getUnprovisionMember = async () => {
  return await Membership.findOne({ profileCreated: false, registrationType: registration }).lean();
};

export {
  addMembership,
  getActiveMember,
  getDisabledMember,
  getMember,
  getMemberships,
  getUnprovisionMember,
  updateMembership,
};
