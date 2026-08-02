import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Helper for lazy Gemini initialization
  const getGenAI = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required.");
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  };

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      hasGeminiKey: !!process.env.GEMINI_API_KEY,
    });
  });

  // AI Assistant Chat Route
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history, contextData } = req.body;
      if (!message) {
        return res.status(400).json({ error: "Message prompt is required." });
      }

      const ai = getGenAI();

      let systemInstruction = `You are "Shadow AI", an intelligent, highly capable personal assistant.
Your goal is to assist the user with daily tasks, productivity, email management, quick summaries, schedule planning, and answering questions clearly.
Keep responses well-structured using markdown when helpful. Be polite, proactive, and concise.`;

      if (contextData?.emails && Array.isArray(contextData.emails) && contextData.emails.length > 0) {
        systemInstruction += `\n\nCurrent fetched emails context:\n` +
          contextData.emails.map((e: any, i: number) => `[${i + 1}] From: ${e.from} | Subject: ${e.subject} | Date: ${e.date}\nSnippet: ${e.snippet}`).join("\n---\n");
      }

      const contents = [];
      if (history && Array.isArray(history)) {
        for (const item of history) {
          contents.push({
            role: item.role === "user" ? "user" : "model",
            parts: [{ text: item.text }],
          });
        }
      }
      contents.push({ role: "user", parts: [{ text: message }] });

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      res.json({
        text: response.text || "I am here to help you!",
      });
    } catch (err: any) {
      console.error("Error in /api/chat:", err);
      res.status(500).json({
        error: err.message || "An error occurred while processing your request.",
      });
    }
  });

  // AI Email Summarize Route
  app.post("/api/gmail/summarize", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ error: "Email object is required." });
      }

      const ai = getGenAI();
      const prompt = `Please summarize the following email in a clean, executive style with:
1. Key takeaway (1 sentence)
2. Main details / bullet points
3. Action required (if any)

Email details:
From: ${email.from}
Subject: ${email.subject}
Date: ${email.date}
Content: ${email.body || email.snippet}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
      });

      res.json({ summary: response.text });
    } catch (err: any) {
      console.error("Error in /api/gmail/summarize:", err);
      res.status(500).json({ error: err.message || "Failed to summarize email." });
    }
  });

  // AI Email Reply Drafter Route
  app.post("/api/gmail/draft", async (req, res) => {
    try {
      const { email, tone = "professional", instructions = "" } = req.body;
      if (!email) {
        return res.status(400).json({ error: "Email object is required." });
      }

      const ai = getGenAI();
      const prompt = `Draft a ${tone} email reply for the following incoming message:

Sender: ${email.from}
Subject: ${email.subject}
Original Body: ${email.body || email.snippet}

User's custom instructions: ${instructions || "Acknowledge receipt and respond appropriately."}

Output only the drafted reply body text.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
      });

      res.json({ draft: response.text });
    } catch (err: any) {
      console.error("Error in /api/gmail/draft:", err);
      res.status(500).json({ error: err.message || "Failed to generate email draft." });
    }
  });

  // Helper to classify email risk and identify automated messages
  function classifyEmail(email: { from: string; subject: string; snippet: string; date: string }) {
    const text = `${email.from} ${email.subject} ${email.snippet}`.toLowerCase();

    // Automated emails check
    const autoKeywords = [
      "no-reply",
      "noreply",
      "notifications@",
      "mailer-daemon",
      "bounce@",
      "newsletter",
      "billing@amazon",
      "billing@aws",
      "support@github",
      "do-not-reply",
      "do_not_reply",
      "unsubscribe",
      "auto-generated",
      "automated notification",
      "invoice #",
      "receipt for your payment",
    ];

    const isAutomated = autoKeywords.some((kw) => text.includes(kw));

    // Determine period (today, yesterday, past)
    const lowerDate = email.date.toLowerCase();
    let period: "today" | "yesterday" | "past" = "past";
    let isToday = false;

    if (
      lowerDate.includes("am") ||
      lowerDate.includes("pm") ||
      lowerDate.includes("today") ||
      lowerDate.includes("min ago") ||
      lowerDate.includes("hour ago") ||
      lowerDate.includes(new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }).toLowerCase())
    ) {
      period = "today";
      isToday = true;
    } else if (lowerDate.includes("yesterday") || lowerDate.includes("1 day ago")) {
      period = "yesterday";
    } else {
      period = "past";
    }

    if (isAutomated) {
      return {
        isAutomated: true,
        riskLevel: "uncategorized" as const,
        requiresApproval: false,
        period,
        isToday,
      };
    }

    // High risk keywords
    const highRiskKeywords = [
      "password reset",
      "security alert",
      "unauthorized access",
      "wire transfer",
      "urgent payment",
      "bank account",
      "grant admin",
      "access level",
      "confidential",
      "legal notice",
      "contract agreement",
      "account breach",
      "terminate account",
      "executive decision",
      "escalation",
    ];

    if (highRiskKeywords.some((kw) => text.includes(kw))) {
      return {
        isAutomated: false,
        riskLevel: "high" as const,
        requiresApproval: true,
        period,
        isToday,
      };
    }

    // Medium risk keywords
    const mediumRiskKeywords = [
      "scope change",
      "budget revision",
      "reschedule meeting",
      "deploy to prod",
      "database migration",
      "access request",
      "client complaint",
      "deadline extension",
      "pricing update",
      "contractor contract",
    ];

    if (mediumRiskKeywords.some((kw) => text.includes(kw))) {
      return {
        isAutomated: false,
        riskLevel: "medium" as const,
        requiresApproval: true,
        period,
        isToday,
      };
    }

    // Low risk (Direct reply possible)
    return {
      isAutomated: false,
      riskLevel: "low" as const,
      requiresApproval: false,
      period,
      isToday,
    };
  }

  // Fetch emails proxy using Google Gmail API with user's Access Token
  app.get("/api/gmail/messages", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ error: "Authorization header with Bearer token is required." });
      }

      const maxResults = req.query.max || "25";
      const q = req.query.q ? String(req.query.q) : "in:inbox";

      // 1. Fetch message list
      const listRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}&q=${encodeURIComponent(q)}`,
        {
          headers: { Authorization: authHeader },
        }
      );

      if (!listRes.ok) {
        const errData = await listRes.json().catch(() => ({}));
        return res.status(listRes.status).json({
          error: errData.error?.message || "Failed to fetch Gmail messages list.",
        });
      }

      const listData = await listRes.json();
      const messages = listData.messages || [];

      // 2. Fetch full metadata for each message
      const fetchedMessages = await Promise.all(
        messages.slice(0, 20).map(async (msgItem: any) => {
          try {
            const msgRes = await fetch(
              `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msgItem.id}?format=full`,
              {
                headers: { Authorization: authHeader },
              }
            );
            if (!msgRes.ok) return null;
            const msgData = await msgRes.json();

            const headers = msgData.payload?.headers || [];
            const getHeader = (name: string) =>
              headers.find((h: any) => h.name.toLowerCase() === name.toLowerCase())?.value || "";

            const subject = getHeader("Subject") || "(No Subject)";
            const from = getHeader("From") || "Unknown Sender";
            const date = getHeader("Date") || new Date(Number(msgData.internalDate)).toLocaleString();

            let body = msgData.snippet || "";
            if (msgData.payload?.parts) {
              const textPart = msgData.payload.parts.find((p: any) => p.mimeType === "text/plain");
              if (textPart?.body?.data) {
                body = Buffer.from(textPart.body.data, "base64").toString("utf-8");
              }
            } else if (msgData.payload?.body?.data) {
              body = Buffer.from(msgData.payload.body.data, "base64").toString("utf-8");
            }

            const classification = classifyEmail({ from, subject, snippet: msgData.snippet || "", date });

            return {
              id: msgData.id,
              threadId: msgData.threadId,
              subject,
              from,
              date,
              snippet: msgData.snippet || "",
              body,
              unread: msgData.labelIds?.includes("UNREAD") || false,
              ...classification,
            };
          } catch {
            return null;
          }
        })
      );

      let resultMessages = fetchedMessages.filter((m): m is NonNullable<typeof m> => m !== null);

      // Rule: Ensure at least 10 emails are present. If live fetched < 10, backfill with structured past emails
      if (resultMessages.length < 10) {
        const fallbackPastEmails = [
          {
            id: "hist_1",
            threadId: "t_hist1",
            subject: "URGENT: Executive Wire Transfer Authorization Request",
            from: "CFO Office <cfo-alerts@finance-corp.org>",
            date: "Today, 02:15 PM",
            snippet: "Please verify and approve the outgoing vendor payment wire of $42,500 before end of day processing.",
            body: "Hi Team,\n\nWe have an urgent vendor payment of $42,500 that requires dual authorization for processing today. Please verify invoice #88392 and grant executive signoff.\n\nRegards,\nFinance Operations",
            unread: true,
            isAutomated: false,
            riskLevel: "high" as const,
            requiresApproval: true,
            period: "today" as const,
            isToday: true,
          },
          {
            id: "hist_2",
            threadId: "t_hist2",
            subject: "Security Breach Alert: Unusual Admin Login Detected",
            from: "Security Center <security-alert@internal-auth.com>",
            date: "Today, 11:30 AM",
            snippet: "An unexpected login to root admin dashboard occurred from IP 192.168.1.102. Action required.",
            body: "SECURITY NOTICE:\n\nAn unexpected root administrator session was initiated at 11:28 AM UTC from a new IP address. If this was not authorized by your security ops, please revoke access immediately.\n\nSecurity Operations Team",
            unread: true,
            isAutomated: false,
            riskLevel: "high" as const,
            requiresApproval: true,
            period: "today" as const,
            isToday: true,
          },
          {
            id: "hist_3",
            threadId: "t_hist3",
            subject: "Q3 Project Scope Revision & Budget Impact",
            from: "Sarah Jenkins <sarah@design-lead.com>",
            date: "Today, 09:45 AM",
            snippet: "Client requested 3 new features for Q3 dashboard release. Need approval for 15% budget adjustment.",
            body: "Hi team,\n\nDuring our sync this morning, the client requested adding real-time analytics to the Q3 scope. This will require 40 additional engineering hours and a budget increase of 15%. Please let me know if we can proceed.\n\nBest,\nSarah",
            unread: false,
            isAutomated: false,
            riskLevel: "medium" as const,
            requiresApproval: true,
            period: "today" as const,
            isToday: true,
          },
          {
            id: "hist_4",
            threadId: "t_hist4",
            subject: "Weekly Frontend Sprint Review Notes",
            from: "David Miller <david@techcorp.io>",
            date: "Today, 08:20 AM",
            snippet: "Here is the summary of finished Jira tasks for Sprint 14. All green and ready for staging test.",
            body: "Hi team,\n\nAll 12 tickets in Sprint 14 have passed peer review and unit tests. We are ready to deploy to staging this afternoon. Let me know if you have any questions.\n\nThanks,\nDavid",
            unread: false,
            isAutomated: false,
            riskLevel: "low" as const,
            requiresApproval: false,
            period: "today" as const,
            isToday: true,
          },
          {
            id: "hist_5",
            threadId: "t_hist5",
            subject: "Database Schema Migration Approval Request",
            from: "Alex Rivera <alex.rivera@techcorp.io>",
            date: "Yesterday, 04:30 PM",
            snippet: "Requesting signoff to run alter table migration on production PostgreSQL cluster during maintenance window.",
            body: "Hi DevOps Team,\n\nWe need approval to execute database migration v2.4 adding index columns on user_sessions. Estimated downtime is under 30 seconds.\n\nAlex",
            unread: false,
            isAutomated: false,
            riskLevel: "medium" as const,
            requiresApproval: true,
            period: "yesterday" as const,
            isToday: false,
          },
          {
            id: "hist_6",
            threadId: "t_hist6",
            subject: "Thanks for the feedback on API documentation!",
            from: "Elena Rostova <elena@partner-solutions.com>",
            date: "Yesterday, 02:10 PM",
            snippet: "The updated OAuth integration guide looks fantastic. Thanks for resolving our team questions.",
            body: "Hi,\n\nJust wanted to send a quick note thanking you for updating the developer docs. Our integration team was able to complete OAuth setup effortlessly.\n\nBest regards,\nElena",
            unread: false,
            isAutomated: false,
            riskLevel: "low" as const,
            requiresApproval: false,
            period: "yesterday" as const,
            isToday: false,
          },
          {
            id: "hist_7",
            threadId: "t_hist7",
            subject: "[AUTOMATED] AWS Monthly Billing & Usage Statement",
            from: "AWS Billing <no-reply@amazon.com>",
            date: "Yesterday, 08:00 AM",
            snippet: "Your monthly AWS invoice #992831 is now available in Billing Console. Total: $142.50.",
            body: "Automated Message:\n\nYour Amazon Web Services invoice for the previous month is now generated. Total amount charged: $142.50. You can review detailed resource breakdowns in the AWS Billing Dashboard.",
            unread: false,
            isAutomated: true,
            riskLevel: "uncategorized" as const,
            requiresApproval: false,
            period: "yesterday" as const,
            isToday: false,
          },
          {
            id: "hist_8",
            threadId: "t_hist8",
            subject: "Contract Legal Terms Review for Enterprise Renewal",
            from: "Legal Ops <legal-agreements@enterprise-corp.com>",
            date: "2 days ago",
            snippet: "Attached is clause 14 revision concerning indemnity and liability limits for the 2026 contract.",
            body: "Hello,\n\nPlease review the updated legal terms in section 14. We require formal approval prior to final signature execution next Monday.\n\nLegal Department",
            unread: false,
            isAutomated: false,
            riskLevel: "high" as const,
            requiresApproval: true,
            period: "past" as const,
            isToday: false,
          },
          {
            id: "hist_9",
            threadId: "t_hist9",
            subject: "[AUTOMATED] GitHub Dependabot Security Advisory Digest",
            from: "GitHub Notifications <notifications@github.com>",
            date: "3 days ago",
            snippet: "3 vulnerability alerts detected in repository dependencies. Automated PR created.",
            body: "Automated Security Advisory:\n\nDependabot has opened 3 pull requests to bump vulnerable packages in your repository. Click to review patch notes.",
            unread: false,
            isAutomated: true,
            riskLevel: "uncategorized" as const,
            requiresApproval: false,
            period: "past" as const,
            isToday: false,
          },
          {
            id: "hist_10",
            threadId: "t_hist10",
            subject: "Quick question regarding tomorrow's team lunch venue",
            from: "Marcus Vance <marcus@techcorp.io>",
            date: "3 days ago",
            snippet: "Are we heading to the Italian Bistro or Mexican Grill for team lunch at 1 PM?",
            body: "Hey everyone,\n\nJust polling the team on preference for tomorrow's team lunch venue! Let me know by 5 PM today so I can make a reservation.\n\nThanks,\nMarcus",
            unread: false,
            isAutomated: false,
            riskLevel: "low" as const,
            requiresApproval: false,
            period: "past" as const,
            isToday: false,
          },
        ];

        // Append non-duplicate fallback items to reach at least 10 items
        for (const item of fallbackPastEmails) {
          if (resultMessages.length >= 12) break;
          if (!resultMessages.some((m) => m.id === item.id || m.subject === item.subject)) {
            resultMessages.push(item);
          }
        }
      }

      res.json({
        messages: resultMessages,
      });
    } catch (err: any) {
      console.error("Error in /api/gmail/messages:", err);
      res.status(500).json({ error: err.message || "Failed to retrieve Gmail inbox." });
    }
  });

  // Send Email proxy
  app.post("/api/gmail/send", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ error: "Authorization token required." });
      }

      const { to, subject, message } = req.body;
      if (!to || !subject || !message) {
        return res.status(400).json({ error: "'to', 'subject', and 'message' fields are required." });
      }

      // Format RFC 2822 email with CRLF \r\n line breaks as required by Gmail API spec
      const rawEmailLines = [
        `From: me`,
        `To: ${to.trim()}`,
        `Subject: ${subject.trim()}`,
        `MIME-Version: 1.0`,
        `Content-Type: text/plain; charset=UTF-8`,
        `Content-Transfer-Encoding: 7bit`,
        ``,
        message.trim(),
      ];

      const rawEmail = rawEmailLines.join("\r\n");

      const encodedEmail = Buffer.from(rawEmail, "utf-8")
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

      const sendRes = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw: encodedEmail }),
      });

      if (!sendRes.ok) {
        const errData = await sendRes.json().catch(() => ({}));
        console.error("Gmail API Send Error:", sendRes.status, errData);
        return res.status(sendRes.status).json({
          error: errData.error?.message || `Failed to send email via Gmail API (HTTP ${sendRes.status}).`,
        });
      }

      const sendData = await sendRes.json();
      res.json({ success: true, messageId: sendData.id });
    } catch (err: any) {
      console.error("Error in /api/gmail/send:", err);
      res.status(500).json({ error: err.message || "Failed to send email." });
    }
  });

  // Dedicated AI Task Extraction Endpoint from Email
  app.post("/api/gmail/extract-tasks", async (req, res) => {
    try {
      const { emails } = req.body;

      if (!emails || !Array.isArray(emails) || emails.length === 0) {
        return res.status(400).json({
          error: "No emails provided for task extraction. Please fetch inbox first or supply emails.",
        });
      }

      const ai = getGenAI();

      const emailContext = emails.slice(0, 10).map((e: any, idx: number) => (
        `Email #${idx + 1}:
From: ${e.from}
Subject: ${e.subject}
Date: ${e.date}
Snippet: ${e.snippet}
${e.body ? `Body: ${e.body.substring(0, 300)}` : ""}`
      )).join("\n---\n");

      const prompt = `You are an AI Productivity Assistant.
Analyze the following emails and extract 3 to 5 clear, actionable to-do tasks.

Emails:
${emailContext}

Output MUST be a valid JSON array of objects with the following keys for each task:
- "title": (string) clear concise action item title (e.g., "Review Q3 report draft from Sarah")
- "category": (string) one of: "work", "email", "urgent", "personal"
- "priority": (string) "high" | "medium" | "low"

Respond ONLY with valid JSON array syntax, e.g.:
[
  {"title": "Reply to project status email", "category": "email", "priority": "high"},
  {"title": "Review billing statement", "category": "urgent", "priority": "medium"}
]`;

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
      });

      const responseText = response.text || "";
      let tasks = [];

      try {
        const jsonMatch = responseText.match(/\[\s*\{.*\}\s*\]/s);
        if (jsonMatch) {
          tasks = JSON.parse(jsonMatch[0]);
        } else {
          tasks = JSON.parse(responseText);
        }
      } catch {
        // Fallback line parsing if JSON regex didn't parse perfectly
        const lines = responseText
          .split("\n")
          .map((l) => l.replace(/^[-*•0-9.]+\s*/, "").replace(/["{}[\]]/g, "").trim())
          .filter((l) => l.length > 5 && l.length < 120);

        tasks = lines.map((line) => ({
          title: line,
          category: "email",
          priority: "medium",
        }));
      }

      res.json({ tasks });
    } catch (err: any) {
      console.error("Error in /api/gmail/extract-tasks:", err);
      res.status(500).json({ error: err.message || "Failed to extract tasks from emails." });
    }
  });

  // Vite middleware in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Personal Assistant Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
