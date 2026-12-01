import { model, type Model } from "mongoose";
import { adminSchema, curatorSchema, explorerSchema, userSchema, type Role, type UserDoc } from "./schema";

export const UserModel = model<UserDoc>("User", userSchema);
export const ExplorerModel = UserModel.discriminator("EXPLORER", explorerSchema);
export const CuratorModel = UserModel.discriminator("CURATOR", curatorSchema);
export const AdminModel = UserModel.discriminator("ADMIN", adminSchema);

const byRole: Record<Role, Model<UserDoc>> = {
  EXPLORER: ExplorerModel as unknown as Model<UserDoc>,
  CURATOR: CuratorModel as unknown as Model<UserDoc>,
  ADMIN: AdminModel as unknown as Model<UserDoc>,
};

export const modelForRole = (role: Role) => byRole[role];
