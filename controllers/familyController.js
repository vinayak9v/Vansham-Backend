const db = require("../config/db");

/* =========================
   CREATE FAMILY TREE
========================= */
exports.createTree = async (req, res) => {
  try {
    // 1️⃣ Debug logs
    console.log("User ID from Protect Middleware:", req.user?.userId);
    console.log("Incoming Body:", req.body);

    // 2️⃣ Extract tree_name (multiple key support)
    const tree_name =
      req.body?.tree_name ||
      req.body?.treeName ||
      req.body?.tree;

    // 3️⃣ Basic validation
    if (!tree_name) {
      return res.status(400).json({
        success: false,
        message: "tree_name is required in the request body",
      });
    }

    if (!req.user?.userId) {
      return res.status(401).json({
        success: false,
        message: "User authentication failed. No user ID found.",
      });
    }

    const userId = req.user.userId;

    // 🔥 4️⃣ CHECK: Does user already have a tree?
    const [existingTrees] = await db.query(
      "SELECT id FROM family_trees WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (existingTrees.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Family tree already exists for this user",
        tree_id: existingTrees[0].id,
      });
    }

    // 5️⃣ Create tree
    const query =
      "INSERT INTO family_trees (user_id, tree_name) VALUES (?, ?)";
    const [result] = await db.query(query, [userId, tree_name]);

    // 6️⃣ Success response
    res.status(201).json({
      success: true,
      message: "Family tree created successfully",
      data: {
        tree_id: result.insertId,
        tree_name: tree_name,
      },
    });
  } catch (err) {
    console.error("DATABASE ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error while creating family tree",
      error: err.message,
    });
  }
};

/* =========================
   ADD ROOT MEMBER
========================= */
exports.addRootMember = async (req, res) => {
  try {
    const userId = req.user.userId; // from JWT
    const { full_name, gender } = req.body || {};

    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    if (!full_name) {
      return res.status(400).json({ message: "full_name is required" });
    }

    // 1️⃣ Get tree_id using user_id
    const [trees] = await db.query(
      "SELECT id FROM family_trees WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (trees.length === 0) {
      return res.status(400).json({
        message: "Family tree not found for this user"
      });
    }

    const tree_id = trees[0].id;

    // 2️⃣ Insert root member
    const [result] = await db.query(
      `INSERT INTO family_members
       (tree_id, parent_id, level, full_name, gender)
       VALUES (?, NULL, 0, ?, ?)`,
      [tree_id, full_name, gender]
    );

    res.json({
      message: "Root member added",
      member_id: result.insertId,
      tree_id
    });

  } catch (err) {
    console.error("ADD ROOT ERROR:", err);
    res.status(500).json({ message: "Failed to add root member" });
  }
};

/* =========================
   ADD CHILD MEMBER
========================= */
exports.addChildMember = async (req, res) => {
  try {
    const userId = req.user.userId; // from JWT
    const { parent_id, full_name, gender } = req.body || {};

    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    if (!parent_id || !full_name) {
      return res.status(400).json({ message: "parent_id and full_name required" });
    }

    // 1️⃣ Get tree_id for this user
    const [trees] = await db.query(
      "SELECT id FROM family_trees WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (trees.length === 0) {
      return res.status(400).json({
        message: "Family tree not found for this user"
      });
    }

    const tree_id = trees[0].id;

    // 2️⃣ Get parent & verify it belongs to same tree
    const [[parent]] = await db.query(
      "SELECT level, tree_id FROM family_members WHERE id = ?",
      [parent_id]
    );

    if (!parent) {
      return res.status(404).json({ message: "Parent not found" });
    }

    if (parent.tree_id !== tree_id) {
      return res.status(403).json({
        message: "Parent does not belong to your tree"
      });
    }

    const level = parent.level + 1;

    // 3️⃣ Insert child
    const [result] = await db.query(
      `INSERT INTO family_members
       (tree_id, parent_id, level, full_name, gender)
       VALUES (?, ?, ?, ?, ?)`,
      [tree_id, parent_id, level, full_name, gender]
    );

    res.json({
      message: "Child member added",
      member_id: result.insertId,
      tree_id
    });

  } catch (err) {
    console.error("ADD CHILD ERROR:", err);
    res.status(500).json({ message: "Failed to add child" });
  }
};

/* =========================
   ADD SPOUSE
========================= */
exports.addSpouse = async (req, res) => {
  try {

    const userId = req.user.userId;
    const { member_id, full_name, gender } = req.body || {};

    if (!member_id || !full_name) {
      return res.status(400).json({
        message: "member_id and full_name required"
      });
    }

    // 1️⃣ Get tree_id from family_trees
    const [trees] = await db.query(
      "SELECT id FROM family_trees WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (trees.length === 0) {
      return res.status(400).json({
        message: "Family tree not found"
      });
    }

    const tree_id = trees[0].id;

    // 2️⃣ Get partner level
    const [[partner]] = await db.query(
      "SELECT level FROM family_members WHERE id = ?",
      [member_id]
    );

    if (!partner) {
      return res.status(404).json({
        message: "Partner not found"
      });
    }

    // 3️⃣ Insert spouse
    const [spouseResult] = await db.query(
      `INSERT INTO family_members
       (tree_id, parent_id, level, full_name, gender)
       VALUES (?, NULL, ?, ?, ?)`,
      [tree_id, partner.level, full_name, gender]
    );

    const spouseId = spouseResult.insertId;

    // 4️⃣ Insert spouse relation
    await db.query(
      `INSERT INTO family_spouses (member_id, spouse_id)
       VALUES (?, ?), (?, ?)`,
      [member_id, spouseId, spouseId, member_id]
    );

    res.json({
      message: "Spouse added",
      spouse_id: spouseId,
      tree_id
    });

  } catch (err) {
    console.error("ADD SPOUSE ERROR:", err);
    res.status(500).json({
      message: "Failed to add spouse"
    });
  }
};

/* =========================
   GET TREES BY USER
========================= */
exports.getTreesByUser = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [rows] = await db.query(
      "SELECT * FROM family_trees WHERE user_id = ?",
      [userId]
    );

    res.json({ data: rows });
  } catch (err) {
    console.error("GET TREES ERROR:", err);
    res.status(500).json({ message: "Failed to fetch trees" });
  }
};

/* =========================
   GET FULL TREE
========================= */
exports.getFullTree = async (req, res) => {
  try {

    const userId = req.user.userId;

    if (!userId) {
      return res.status(401).json({
        message: "User not authenticated"
      });
    }

    // 1️⃣ Get tree_id
    const [trees] = await db.query(
      "SELECT id FROM family_trees WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (trees.length === 0) {
      return res.status(404).json({
        message: "Family tree not found"
      });
    }

    const treeId = trees[0].id;

    // 2️⃣ Get members
    const [members] = await db.query(
      "SELECT * FROM family_members WHERE tree_id = ?",
      [treeId]
    );

    // 3️⃣ Get spouses
    const [spouses] = await db.query(
      `SELECT * FROM family_spouses
       WHERE member_id IN (
         SELECT id FROM family_members WHERE tree_id = ?
       )`,
      [treeId]
    );

    // 4️⃣ Create spouse set
    const spouseSet = new Set();
    spouses.forEach(s => {
      spouseSet.add(s.member_id);
      spouseSet.add(s.spouse_id);
    });

    // 5️⃣ Add role
    const membersWithRole = members.map(member => {

      let role = "ROOT";

      if (member.parent_id !== null) {
        role = "CHILD";
      }

      if (spouseSet.has(member.id) && member.parent_id === null) {
        role = "SPOUSE";
      }

      return {
        ...member,
        role
      };

    });

    res.json({
      tree_id: treeId,
      members: membersWithRole,
      spouses
    });

  } catch (err) {
    console.error("GET TREE ERROR:", err);
    res.status(500).json({
      message: "Failed to fetch family tree"
    });
  }
};