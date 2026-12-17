const { Model, DataTypes } = require("sequelize");
const bcrypt = require("bcryptjs");

const ALLOWED_ROLES = ["user", "creator", "student", "instructor", "admin", "superadmin"];

class User extends Model {
  get _id() {
    return this.id;
  }

  async comparePassword(candidatePassword) {
    if (!this.password) return false;
    return bcrypt.compare(candidatePassword, this.password);
  }

  toJSON() {
    const values = { ...this.get({ plain: true }) };
    delete values.password;

    if (values.id !== undefined) {
      values._id = values.id;
    }

    if (
      values.chessWins !== undefined ||
      values.chessLosses !== undefined ||
      values.chessDraws !== undefined
    ) {
      values.chessStats = {
        wins: values.chessWins || 0,
        losses: values.chessLosses || 0,
        draws: values.chessDraws || 0,
      };
    } else if (!values.chessStats) {
      values.chessStats = { wins: 0, losses: 0, draws: 0 };
    }
    delete values.chessWins;
    delete values.chessLosses;
    delete values.chessDraws;

    if (values.xp !== undefined) {
      values.level = Math.floor((values.xp || 0) / 100) + 1;
    }

    if (!Array.isArray(values.badges)) {
      values.badges = [];
    }

    return values;
  }
}

function normalizeEmailAndPassword(user) {
  if (user.email) {
    user.email = String(user.email).trim().toLowerCase();
  }
  if (user.username) {
    user.username = String(user.username).trim();
  }
  if (user.name) {
    user.name = String(user.name).trim();
  }
}

function initUserModel(sequelize) {
  User.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
          len: { args: [2, 100], msg: "Name must be between 2 and 100 characters" },
        },
      },
      username: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
        validate: {
          len: { args: [2, 50], msg: "Username must be between 2 and 50 characters" },
        },
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: true,
        validate: {
          isEmail: { msg: "Valid email is required" },
          len: { args: [3, 150], msg: "Email cannot exceed 150 characters" },
        },
      },
      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
          len: { args: [6, 255], msg: "Password must be at least 6 characters" },
        },
      },
      profileImage: {
        type: DataTypes.STRING(1000),
        allowNull: true,
        defaultValue: null,
      },
      bio: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: "",
      },
      role: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: "student",
        validate: {
          isIn: { args: [ALLOWED_ROLES], msg: "Invalid user role" },
        },
      },
      xp: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      streak: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
        validate: { min: 0 },
      },
      chessRating: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1200,
        validate: { min: 100 },
      },
      chessWins: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      chessLosses: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      chessDraws: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      chessStats: {
        type: DataTypes.VIRTUAL,
        get() {
          return {
            wins: this.getDataValue("chessWins") || 0,
            losses: this.getDataValue("chessLosses") || 0,
            draws: this.getDataValue("chessDraws") || 0,
          };
        },
        set(val) {
          if (val && typeof val === "object") {
            if (val.wins !== undefined) this.setDataValue("chessWins", Number(val.wins) || 0);
            if (val.losses !== undefined) this.setDataValue("chessLosses", Number(val.losses) || 0);
            if (val.draws !== undefined) this.setDataValue("chessDraws", Number(val.draws) || 0);
          }
        },
      },
      badges: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
      },
      isBanned: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      banReason: {
        type: DataTypes.STRING(500),
        allowNull: true,
        defaultValue: null,
      },
      level: {
        type: DataTypes.VIRTUAL,
        get() {
          return Math.floor((this.getDataValue("xp") || 0) / 100) + 1;
        },
      },
    },
    {
      sequelize,
      modelName: "User",
      tableName: "users",
      timestamps: true,
      defaultScope: {
        attributes: { exclude: ["password"] },
      },
      scopes: {
        withPassword: {
          attributes: { include: ["password"] },
        },
      },
      indexes: [
        { fields: ["xp"] },
        { fields: ["chessRating"] },
      ],
      hooks: {
        beforeValidate(user) {
          normalizeEmailAndPassword(user);
        },
        async beforeCreate(user) {
          normalizeEmailAndPassword(user);
          if (user.password && !user.password.startsWith("$2")) {
            user.password = await bcrypt.hash(user.password, 10);
          }
        },
        async beforeUpdate(user) {
          normalizeEmailAndPassword(user);
          if (user.changed("password") && user.password && !user.password.startsWith("$2")) {
            user.password = await bcrypt.hash(user.password, 10);
          }
        },
      },
    }
  );

  return User;
}

module.exports = { User, initUserModel };
