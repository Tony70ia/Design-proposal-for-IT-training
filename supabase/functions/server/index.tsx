import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
import { createClient } from "npm:@supabase/supabase-js";

const app = new Hono();

// Create Supabase client
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-290e9736/health", (c) => {
  return c.json({ status: "ok" });
});

// ==================== AUTH ROUTES ====================

// Sign up
app.post("/make-server-290e9736/auth/signup", async (c) => {
  try {
    const { email, password, name } = await c.req.json();
    
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      email_confirm: true, // Auto-confirm since email server not configured
    });

    if (error) {
      console.error("Error signing up:", error);
      return c.json({ error: error.message }, 400);
    }

    // Store user data in KV store
    await kv.set(`user:${data.user.id}`, {
      id: data.user.id,
      email,
      name,
      role: 'participant', // Default role
      createdAt: new Date().toISOString(),
    });

    return c.json({ user: data.user });
  } catch (error) {
    console.error("Sign up error:", error);
    return c.json({ error: "Sign up failed" }, 500);
  }
});

// Initialize default admins
app.post("/make-server-290e9736/auth/init-admins", async (c) => {
  try {
    const defaultAdmins = [
      'antonioalvaradob@gmail.com',
      'aalvaradob@baccredomatic.gt'
    ];

    for (const email of defaultAdmins) {
      const users = await kv.getByPrefix('user:');
      const existingUser = users.find((u: any) => u.email === email);
      
      if (existingUser) {
        await kv.set(`user:${existingUser.id}`, { ...existingUser, role: 'admin' });
      }
    }

    return c.json({ success: true });
  } catch (error) {
    console.error("Init admins error:", error);
    return c.json({ error: "Failed to initialize admins" }, 500);
  }
});

// Get current user
app.get("/make-server-290e9736/auth/me", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const userData = await kv.get(`user:${user.id}`);
    return c.json({ user: userData || { id: user.id, email: user.email, role: 'participant' } });
  } catch (error) {
    console.error("Get user error:", error);
    return c.json({ error: "Failed to get user" }, 500);
  }
});

// Update user role (admin only)
app.put("/make-server-290e9736/users/:userId/role", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { userId } = c.req.param();
    const { role } = await c.req.json();

    const targetUser = await kv.get(`user:${userId}`);
    if (!targetUser) {
      return c.json({ error: "User not found" }, 404);
    }

    await kv.set(`user:${userId}`, { ...targetUser, role });
    return c.json({ success: true });
  } catch (error) {
    console.error("Update role error:", error);
    return c.json({ error: "Failed to update role" }, 500);
  }
});

// ==================== AREA ROUTES ====================

// Get all areas
app.get("/make-server-290e9736/areas", async (c) => {
  try {
    const areas = await kv.getByPrefix('area:');
    return c.json({ areas: areas || [] });
  } catch (error) {
    console.error("Get areas error:", error);
    return c.json({ error: "Failed to get areas" }, 500);
  }
});

// Get single area
app.get("/make-server-290e9736/areas/:areaId", async (c) => {
  try {
    const { areaId } = c.req.param();
    const area = await kv.get(`area:${areaId}`);
    
    if (!area) {
      return c.json({ error: "Area not found" }, 404);
    }

    return c.json({ area });
  } catch (error) {
    console.error("Get area error:", error);
    return c.json({ error: "Failed to get area" }, 500);
  }
});

// Create area (admin only)
app.post("/make-server-290e9736/areas", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { name, title, message } = await c.req.json();
    const areaId = name.toLowerCase().replace(/\s+/g, '-');

    await kv.set(`area:${areaId}`, {
      id: areaId,
      name,
      title,
      message,
      createdAt: new Date().toISOString(),
    });

    return c.json({ area: { id: areaId, name, title, message } });
  } catch (error) {
    console.error("Create area error:", error);
    return c.json({ error: "Failed to create area" }, 500);
  }
});

// Update area (admin only)
app.put("/make-server-290e9736/areas/:areaId", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { areaId } = c.req.param();
    const updates = await c.req.json();

    const area = await kv.get(`area:${areaId}`);
    if (!area) {
      return c.json({ error: "Area not found" }, 404);
    }

    await kv.set(`area:${areaId}`, { ...area, ...updates });
    return c.json({ success: true });
  } catch (error) {
    console.error("Update area error:", error);
    return c.json({ error: "Failed to update area" }, 500);
  }
});

// Delete area (admin only)
app.delete("/make-server-290e9736/areas/:areaId", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { areaId } = c.req.param();
    await kv.del(`area:${areaId}`);
    
    return c.json({ success: true });
  } catch (error) {
    console.error("Delete area error:", error);
    return c.json({ error: "Failed to delete area" }, 500);
  }
});

// ==================== PHASE ROUTES ====================

// Get phases for an area
app.get("/make-server-290e9736/areas/:areaId/phases", async (c) => {
  try {
    const { areaId } = c.req.param();
    const phases = await kv.getByPrefix(`phase:${areaId}:`);
    return c.json({ phases: phases || [] });
  } catch (error) {
    console.error("Get phases error:", error);
    return c.json({ error: "Failed to get phases" }, 500);
  }
});

// Create phase (admin only)
app.post("/make-server-290e9736/areas/:areaId/phases", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { areaId } = c.req.param();
    const { name, description, order } = await c.req.json();
    const phaseId = `${areaId}:${order}`;

    await kv.set(`phase:${phaseId}`, {
      id: phaseId,
      areaId,
      name,
      description,
      order,
      createdAt: new Date().toISOString(),
    });

    return c.json({ phase: { id: phaseId, areaId, name, description, order } });
  } catch (error) {
    console.error("Create phase error:", error);
    return c.json({ error: "Failed to create phase" }, 500);
  }
});

// Update phase (admin only)
app.put("/make-server-290e9736/phases/:phaseId", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { phaseId } = c.req.param();
    const updates = await c.req.json();

    const phase = await kv.get(`phase:${phaseId}`);
    if (!phase) {
      return c.json({ error: "Phase not found" }, 404);
    }

    await kv.set(`phase:${phaseId}`, { ...phase, ...updates });
    return c.json({ success: true });
  } catch (error) {
    console.error("Update phase error:", error);
    return c.json({ error: "Failed to update phase" }, 500);
  }
});

// Delete phase (admin only)
app.delete("/make-server-290e9736/phases/:phaseId", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { phaseId } = c.req.param();
    await kv.del(`phase:${phaseId}`);
    
    return c.json({ success: true });
  } catch (error) {
    console.error("Delete phase error:", error);
    return c.json({ error: "Failed to delete phase" }, 500);
  }
});

// ==================== LEVEL ROUTES ====================

// Get levels for an area
app.get("/make-server-290e9736/areas/:areaId/levels", async (c) => {
  try {
    const { areaId } = c.req.param();
    const levels = await kv.get(`levels:${areaId}`);
    return c.json({ levels: levels || { practitioner: 0, specialist: 0, architect: 0 } });
  } catch (error) {
    console.error("Get levels error:", error);
    return c.json({ error: "Failed to get levels" }, 500);
  }
});

// Set levels for an area (admin only)
app.put("/make-server-290e9736/areas/:areaId/levels", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { areaId } = c.req.param();
    const { practitioner, specialist, architect } = await c.req.json();

    await kv.set(`levels:${areaId}`, { practitioner, specialist, architect });
    return c.json({ success: true });
  } catch (error) {
    console.error("Set levels error:", error);
    return c.json({ error: "Failed to set levels" }, 500);
  }
});

// ==================== COMPETENCY ROUTES ====================

// Get competencies for an area
app.get("/make-server-290e9736/areas/:areaId/competencies", async (c) => {
  try {
    const { areaId } = c.req.param();
    const competencies = await kv.getByPrefix(`competency:${areaId}:`);
    return c.json({ competencies: competencies || [] });
  } catch (error) {
    console.error("Get competencies error:", error);
    return c.json({ error: "Failed to get competencies" }, 500);
  }
});

// Create/Update competencies for an area (admin only)
app.put("/make-server-290e9736/areas/:areaId/competencies", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { areaId } = c.req.param();
    const { competencies } = await c.req.json();

    // Delete existing competencies
    const existing = await kv.getByPrefix(`competency:${areaId}:`);
    for (const comp of existing) {
      await kv.del(`competency:${areaId}:${comp.name}`);
    }

    // Create new competencies
    for (const comp of competencies) {
      await kv.set(`competency:${areaId}:${comp.name}`, {
        areaId,
        name: comp.name,
        target: comp.target,
      });
    }

    return c.json({ success: true });
  } catch (error) {
    console.error("Update competencies error:", error);
    return c.json({ error: "Failed to update competencies" }, 500);
  }
});

// ==================== MISSION ROUTES ====================

// Get missions for an area
app.get("/make-server-290e9736/areas/:areaId/missions", async (c) => {
  try {
    const { areaId } = c.req.param();
    const missions = await kv.getByPrefix(`mission:${areaId}:`);
    return c.json({ missions: missions || [] });
  } catch (error) {
    console.error("Get missions error:", error);
    return c.json({ error: "Failed to get missions" }, 500);
  }
});

// Create mission (admin only)
app.post("/make-server-290e9736/areas/:areaId/missions", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { areaId } = c.req.param();
    const { month, title, description, points } = await c.req.json();
    const missionId = `${areaId}:${month}`;

    await kv.set(`mission:${missionId}`, {
      id: missionId,
      areaId,
      month,
      title,
      description,
      points,
      createdAt: new Date().toISOString(),
    });

    return c.json({ mission: { id: missionId, areaId, month, title, description, points } });
  } catch (error) {
    console.error("Create mission error:", error);
    return c.json({ error: "Failed to create mission" }, 500);
  }
});

// Update mission (admin only)
app.put("/make-server-290e9736/missions/:missionId", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { missionId } = c.req.param();
    const updates = await c.req.json();

    const mission = await kv.get(`mission:${missionId}`);
    if (!mission) {
      return c.json({ error: "Mission not found" }, 404);
    }

    await kv.set(`mission:${missionId}`, { ...mission, ...updates });
    return c.json({ success: true });
  } catch (error) {
    console.error("Update mission error:", error);
    return c.json({ error: "Failed to update mission" }, 500);
  }
});

// Delete mission (admin only)
app.delete("/make-server-290e9736/missions/:missionId", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { missionId } = c.req.param();
    await kv.del(`mission:${missionId}`);
    
    return c.json({ success: true });
  } catch (error) {
    console.error("Delete mission error:", error);
    return c.json({ error: "Failed to delete mission" }, 500);
  }
});

// ==================== KPI ROUTES ====================

// Get KPIs for an area
app.get("/make-server-290e9736/areas/:areaId/kpis", async (c) => {
  try {
    const { areaId } = c.req.param();
    const kpis = await kv.getByPrefix(`kpi:${areaId}:`);
    return c.json({ kpis: kpis || [] });
  } catch (error) {
    console.error("Get KPIs error:", error);
    return c.json({ error: "Failed to get KPIs" }, 500);
  }
});

// Create/Update KPIs for an area (admin only)
app.put("/make-server-290e9736/areas/:areaId/kpis", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || currentUser.role !== 'admin') {
      return c.json({ error: "Forbidden: Admin access required" }, 403);
    }

    const { areaId } = c.req.param();
    const { kpis } = await c.req.json();

    // Delete existing KPIs
    const existing = await kv.getByPrefix(`kpi:${areaId}:`);
    for (const kpi of existing) {
      await kv.del(`kpi:${areaId}:${kpi.name}`);
    }

    // Create new KPIs
    for (const kpi of kpis) {
      await kv.set(`kpi:${areaId}:${kpi.name}`, {
        areaId,
        name: kpi.name,
        value: kpi.value,
        target: kpi.target,
      });
    }

    return c.json({ success: true });
  } catch (error) {
    console.error("Update KPIs error:", error);
    return c.json({ error: "Failed to update KPIs" }, 500);
  }
});

// ==================== ENROLLMENT ROUTES ====================

// Enroll in area
app.post("/make-server-290e9736/areas/:areaId/enroll", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { areaId } = c.req.param();
    const enrollmentKey = `enrollment:${user.id}:${areaId}`;

    await kv.set(enrollmentKey, {
      userId: user.id,
      areaId,
      enrolledAt: new Date().toISOString(),
    });

    // Initialize progress
    const progressKey = `progress:${user.id}:${areaId}`;
    const existing = await kv.get(progressKey);
    if (!existing) {
      await kv.set(progressKey, {
        userId: user.id,
        areaId,
        points: 0,
        missionsCompleted: 0,
      });
    }

    return c.json({ success: true });
  } catch (error) {
    console.error("Enrollment error:", error);
    return c.json({ error: "Failed to enroll" }, 500);
  }
});

// Check enrollment
app.get("/make-server-290e9736/areas/:areaId/enrollment", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ enrolled: false });
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ enrolled: false });
    }

    const { areaId } = c.req.param();
    const enrollment = await kv.get(`enrollment:${user.id}:${areaId}`);

    return c.json({ enrolled: !!enrollment });
  } catch (error) {
    console.error("Check enrollment error:", error);
    return c.json({ enrolled: false });
  }
});

// ==================== PROGRESS ROUTES ====================

// Submit progress (participant)
app.post("/make-server-290e9736/progress", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { areaId, missionId, points, description } = await c.req.json();
    const submissionId = `${user.id}:${missionId}:${Date.now()}`;

    await kv.set(`submission:${submissionId}`, {
      id: submissionId,
      userId: user.id,
      areaId,
      missionId,
      points,
      description,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    });

    return c.json({ success: true, submissionId });
  } catch (error) {
    console.error("Submit progress error:", error);
    return c.json({ error: "Failed to submit progress" }, 500);
  }
});

// Get pending submissions (leader)
app.get("/make-server-290e9736/submissions/pending", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || (currentUser.role !== 'leader' && currentUser.role !== 'admin')) {
      return c.json({ error: "Forbidden: Leader or Admin access required" }, 403);
    }

    const submissions = await kv.getByPrefix('submission:');
    const pending = submissions.filter((s: any) => s.status === 'pending');

    return c.json({ submissions: pending });
  } catch (error) {
    console.error("Get submissions error:", error);
    return c.json({ error: "Failed to get submissions" }, 500);
  }
});

// Approve/reject submission (leader)
app.put("/make-server-290e9736/submissions/:submissionId", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || (currentUser.role !== 'leader' && currentUser.role !== 'admin')) {
      return c.json({ error: "Forbidden: Leader or Admin access required" }, 403);
    }

    const { submissionId } = c.req.param();
    const { status } = await c.req.json(); // 'approved' or 'rejected'

    const submission = await kv.get(`submission:${submissionId}`);
    if (!submission) {
      return c.json({ error: "Submission not found" }, 404);
    }

    await kv.set(`submission:${submissionId}`, {
      ...submission,
      status,
      reviewedBy: user.id,
      reviewedAt: new Date().toISOString(),
    });

    // If approved, update user progress
    if (status === 'approved') {
      const progressKey = `progress:${submission.userId}:${submission.areaId}`;
      const progress = await kv.get(progressKey) || { 
        userId: submission.userId, 
        areaId: submission.areaId, 
        points: 0, 
        missionsCompleted: 0 
      };

      await kv.set(progressKey, {
        ...progress,
        points: (progress.points || 0) + submission.points,
        missionsCompleted: (progress.missionsCompleted || 0) + 1,
      });
    }

    return c.json({ success: true });
  } catch (error) {
    console.error("Review submission error:", error);
    return c.json({ error: "Failed to review submission" }, 500);
  }
});

// Get user progress for an area
app.get("/make-server-290e9736/areas/:areaId/progress", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { areaId } = c.req.param();
    const progress = await kv.get(`progress:${user.id}:${areaId}`);

    return c.json({ progress: progress || { points: 0, missionsCompleted: 0 } });
  } catch (error) {
    console.error("Get progress error:", error);
    return c.json({ error: "Failed to get progress" }, 500);
  }
});

// ==================== DASHBOARD ROUTES ====================

// Get global dashboard stats
app.get("/make-server-290e9736/dashboard/stats", async (c) => {
  try {
    // Get all areas
    const areas = await kv.getByPrefix('area:');
    
    // Get all progress entries
    const allProgress = await kv.getByPrefix('progress:');
    
    // Calculate stats per area
    const areaStats = [];
    for (const area of areas) {
      const areaProgress = allProgress.filter((p: any) => p.areaId === area.id);
      const activeParticipants = areaProgress.length;
      const totalPoints = areaProgress.reduce((sum: number, p: any) => sum + (p.points || 0), 0);
      const totalMissions = areaProgress.reduce((sum: number, p: any) => sum + (p.missionsCompleted || 0), 0);

      // Get all missions for the area
      const missions = await kv.getByPrefix(`mission:${area.id}:`);
      const totalPossibleMissions = missions.length * activeParticipants;
      const completionRate = totalPossibleMissions > 0 ? (totalMissions / totalPossibleMissions) * 100 : 0;

      areaStats.push({
        areaId: area.id,
        areaName: area.name,
        activeParticipants,
        totalPoints,
        totalMissions,
        completionRate: Math.round(completionRate),
      });
    }

    // Get top 10 participants
    const topParticipants = [];
    const userProgress = new Map();
    
    for (const progress of allProgress) {
      const userId = progress.userId;
      if (!userProgress.has(userId)) {
        userProgress.set(userId, { userId, totalPoints: 0, totalMissions: 0 });
      }
      const userStats = userProgress.get(userId);
      userStats.totalPoints += progress.points || 0;
      userStats.totalMissions += progress.missionsCompleted || 0;
    }

    for (const [userId, stats] of userProgress.entries()) {
      const user = await kv.get(`user:${userId}`);
      if (user) {
        topParticipants.push({
          userId,
          name: user.name || user.email,
          points: stats.totalPoints,
          missions: stats.totalMissions,
        });
      }
    }

    topParticipants.sort((a, b) => b.points - a.points);
    const top10 = topParticipants.slice(0, 10);

    return c.json({
      areaStats,
      topParticipants: top10,
      totalParticipants: userProgress.size,
    });
  } catch (error) {
    console.error("Get dashboard stats error:", error);
    return c.json({ error: "Failed to get dashboard stats" }, 500);
  }
});

// Get competency progress for user in area
app.get("/make-server-290e9736/areas/:areaId/competency-progress", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { areaId } = c.req.param();
    const competencies = await kv.getByPrefix(`competency:${areaId}:`);
    const userCompProgress = await kv.get(`comp-progress:${user.id}:${areaId}`) || {};

    const result = competencies.map((comp: any) => ({
      name: comp.name,
      target: comp.target,
      current: userCompProgress[comp.name] || 0,
    }));

    return c.json({ competencies: result });
  } catch (error) {
    console.error("Get competency progress error:", error);
    return c.json({ error: "Failed to get competency progress" }, 500);
  }
});

// Update competency progress (leader/admin)
app.put("/make-server-290e9736/users/:userId/areas/:areaId/competency-progress", async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    if (!accessToken) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const currentUser = await kv.get(`user:${user.id}`);
    if (!currentUser || (currentUser.role !== 'leader' && currentUser.role !== 'admin')) {
      return c.json({ error: "Forbidden: Leader or Admin access required" }, 403);
    }

    const { userId, areaId } = c.req.param();
    const { competencies } = await c.req.json();

    await kv.set(`comp-progress:${userId}:${areaId}`, competencies);
    return c.json({ success: true });
  } catch (error) {
    console.error("Update competency progress error:", error);
    return c.json({ error: "Failed to update competency progress" }, 500);
  }
});

Deno.serve(app.fetch);