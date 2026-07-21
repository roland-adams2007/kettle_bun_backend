const prisma = require("../lib/prisma");

const unpackName = (user) => {
  if (!user) return null;
  const { name, ...rest } = user;
  return {
    ...rest,
    firstname: name?.[0] ?? "",
    lastname: name?.[1] ?? "",
  };
};

const USER_SELECT = {
  id: true,
  username: true,
  email: true,
  password: true,
  name: true,
  phone: true,
  role: true,
  isActive: true,
  emailVerifiedAt: true,
  createdAt: true,
  updatedAt: true,
};

const User = {
  findByEmail: async (email) => {
    try {
      const user = await prisma.user.findFirst({
        where: { email },
        select: USER_SELECT,
      });
      return unpackName(user);
    } catch (error) {
      console.error("Error finding user by email:", error);
      return null;
    }
  },

  findByUsername: async (username) => {
    try {
      const user = await prisma.user.findFirst({
        where: { username },
        select: USER_SELECT,
      });
      return unpackName(user);
    } catch (error) {
      console.error("Error finding user by username:", error);
      return null;
    }
  },

  findByPhone: async (phone) => {
    try {
      const user = await prisma.user.findFirst({
        where: { phone },
        select: { id: true, phone: true },
      });
      return user;
    } catch (error) {
      console.error("Error finding user by phone:", error);
      return null;
    }
  },

  findById: async (id) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id },
        select: USER_SELECT,
      });
      return unpackName(user);
    } catch (error) {
      console.error("Error finding user by id:", error);
      return null;
    }
  },

  create: async ({
    username,
    firstname,
    lastname,
    email,
    password,
    phone,
    isActive = true,
  }) => {
    try {
      const user = await prisma.user.create({
        data: {
          username,
          name: [firstname, lastname],
          email,
          password,
          phone,
          role: "USER",
          isActive,
          emailVerifiedAt: null,
        },
        select: {
          id: true,
          username: true,
          email: true,
          name: true,
          phone: true,
          isActive: true,
          createdAt: true,
        },
      });
      return unpackName(user);
    } catch (error) {
      console.error("Error creating user:", error);
      return null;
    }
  },

  updateEmailVerification: async (id) => {
    try {
      return await prisma.user.update({
        where: { id },
        data: { emailVerifiedAt: new Date() },
        select: { id: true, email: true, emailVerifiedAt: true },
      });
    } catch (error) {
      console.error("Error updating email verification:", error);
      return null;
    }
  },

  updateLastLogin: async (id) => {
    try {
      return await prisma.user.update({
        where: { id },
        data: { updatedAt: new Date() },
        select: { id: true },
      });
    } catch (error) {
      console.error("Error updating last login:", error);
      return null;
    }
  },

  updatePassword: async (id, hashedPassword) => {
    try {
      return await prisma.user.update({
        where: { id },
        data: { password: hashedPassword },
        select: { id: true },
      });
    } catch (error) {
      console.error("Error updating password:", error);
      return null;
    }
  },

  updateProfile: async (
    id,
    { firstname, lastname, username, phone, password },
  ) => {
    try {
      const data = {};
      if (firstname !== undefined || lastname !== undefined) {
        data.name = [firstname ?? "", lastname ?? ""];
      }
      if (username !== undefined) data.username = username;
      if (phone !== undefined) data.phone = phone;
      if (password !== undefined) data.password = password;

      const user = await prisma.user.update({
        where: { id },
        data,
        select: {
          id: true,
          username: true,
          email: true,
          name: true,
          phone: true,
          isActive: true,
          emailVerifiedAt: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      return unpackName(user);
    } catch (error) {
      console.error("Error updating profile:", error);
      return null;
    }
  },

  deactivateUser: async (id) => {
    try {
      return await prisma.user.update({
        where: { id },
        data: { isActive: false },
        select: { id: true, isActive: true },
      });
    } catch (error) {
      console.error("Error deactivating user:", error);
      return null;
    }
  },
};

const SESSION_USER_SELECT = {
  select: {
    id: true,
    username: true,
    email: true,
    name: true,
    isActive: true,
    emailVerifiedAt: true,
  },
};

const Session = {
  create: async ({ userId, refreshToken, userAgent, ipAddress, expiresAt }) => {
    try {
      return await prisma.session.create({
        data: { userId, refreshToken, userAgent, ipAddress, expiresAt },
        select: {
          id: true,
          sessionId: true,
          userId: true,
          expiresAt: true,
        },
      });
    } catch (error) {
      console.error("Error creating session:", error);
      return null;
    }
  },
  findById: async (sessionId) => {
    try {
      if (!sessionId) return null;
      return await prisma.session.findUnique({
        where: { sessionId },
        select: { id: true, sessionId: true, userId: true, expiresAt: true },
      });
    } catch (error) {
      console.error("Error finding session by sessionId:", error);
      return null;
    }
  },

  findByRefreshToken: async (refreshToken) => {
    try {
      const session = await prisma.session.findUnique({
        where: { refreshToken },
        include: { user: SESSION_USER_SELECT },
      });
      if (!session) return null;
      session.user = unpackName(session.user);
      return session;
    } catch (error) {
      console.error("Error finding session:", error);
      return null;
    }
  },

  deleteByRefreshToken: async (refreshToken) => {
    try {
      return await prisma.session.delete({ where: { refreshToken } });
    } catch (error) {
      console.error("Error deleting session:", error);
      return null;
    }
  },

  deleteAllByUserId: async (userId) => {
    try {
      return await prisma.session.deleteMany({ where: { userId } });
    } catch (error) {
      console.error("Error deleting all sessions for user:", error);
      return null;
    }
  },

  deleteExpired: async () => {
    try {
      return await prisma.session.deleteMany({
        where: { expiresAt: { lt: new Date() } },
      });
    } catch (error) {
      console.error("Error deleting expired sessions:", error);
      return null;
    }
  },
  deleteBySessionId: async (sessionId) => {
    try {
      return await prisma.session.deleteMany({ where: { sessionId } });
    } catch (error) {
      console.error("Error deleting session by sessionId:", error);
      return null;
    }
  },
};

module.exports = { User, Session };
