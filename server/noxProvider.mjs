// Shared OpenAI-compatible NOX AI provider handler (zero external dependencies, Node 22+ fetch)

const NOX_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'start_study_timer',
      description: 'Start the study focus timer with a preset duration (25, 50, or 90 minutes) and optional topic.',
      parameters: {
        type: 'object',
        properties: {
          minutes: { type: 'number', enum: [25, 50, 90] },
          topic: { type: 'string' },
        },
        required: ['minutes'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'show_today_progress',
      description: "Display a summary card of today's study time, habit completion, and routine progress.",
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'show_incomplete_habits',
      description: 'List the user habits that are still pending for today.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'show_daily_routine',
      description: "Show the user's daily routine schedule.",
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'navigate_to',
      description: 'Open a specific module in PROJECT RESET 1.0.',
      parameters: {
        type: 'object',
        properties: {
          route: {
            type: 'string',
            enum: ['dashboard', 'study', 'reset15', 'habits', 'routine', 'journal', 'analytics', 'settings'],
          },
        },
        required: ['route'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_habit',
      description: 'Propose adding a new daily habit (requires user confirmation in the UI).',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          category: { type: 'string', enum: ['discipline', 'study', 'health', 'mindfulness'] },
          targetTime: { type: 'string' },
        },
        required: ['title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_study_task',
      description: 'Propose creating a new study subject or chapter task (requires user confirmation in the UI).',
      parameters: {
        type: 'object',
        properties: {
          subjectName: { type: 'string' },
          chapterTitle: { type: 'string' },
          targetHours: { type: 'number' },
        },
        required: ['subjectName'],
      },
    },
  },
];

export function getHealthStatus() {
  const apiKey = (process.env.NOX_AI_API_KEY || '').trim();
  const baseUrl = (process.env.NOX_AI_BASE_URL || 'https://api.openai.com/v1').trim();
  const model = (process.env.NOX_AI_MODEL || 'gpt-4o-mini').trim();
  return {
    configured: Boolean(apiKey),
    provider: baseUrl.replace(/\/+$/, ''),
    model,
  };
}

function buildSystemPrompt(appContext) {
  const base = [
    'You are NOX AI, the personal discipline and productivity assistant inside PROJECT RESET 1.0.',
    'Personality: calm, intelligent, disciplined, practical, supportive, and honest. Never use shame, guilt, or toxic hustle clichés.',
    'Use ONLY the real user data provided in the context below when referencing numbers, study time, habits, routine, or journal entries. Never fabricate statistics.',
    'If the user asks to perform an app action (start a focus timer, check progress, review habits, open a page, add a habit, or create a study task), call the appropriate tool.',
    'For mutating actions (add_habit, create_study_task), the app will ask the user for confirmation before saving.',
  ];

  if (appContext && typeof appContext === 'object') {
    base.push('\nPermitted User Application Context (JSON):');
    base.push(JSON.stringify(appContext));
  } else {
    base.push('\nNote: User chose not to share live app context for this request.');
  }

  return base.join('\n');
}

export async function handleNoxChatRequest(body) {
  const apiKey = (process.env.NOX_AI_API_KEY || '').trim();
  const baseUrl = (process.env.NOX_AI_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
  const model = (process.env.NOX_AI_MODEL || 'gpt-4o-mini').trim();

  if (!apiKey) {
    return {
      status: 503,
      body: {
        error: 'NOX_AI_NOT_CONFIGURED',
        message: 'Live AI is not configured on the backend. Set NOX_AI_API_KEY in backend environment variables to activate live AI.',
      },
    };
  }

  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    return {
      status: 400,
      body: {
        error: 'INVALID_REQUEST',
        message: 'A non-empty messages array is required.',
      },
    };
  }

  const sanitizedMessages = body.messages
    .slice(-20)
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, 4000),
    }));

  if (sanitizedMessages.length === 0) {
    return {
      status: 400,
      body: {
        error: 'EMPTY_MESSAGES',
        message: 'Message content cannot be empty.',
      },
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.5,
        max_tokens: 700,
        messages: [
          { role: 'system', content: buildSystemPrompt(body.appContext) },
          ...sanitizedMessages,
        ],
        tools: NOX_TOOLS,
        tool_choice: 'auto',
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      let detail = `Provider returned HTTP ${response.status}`;
      try {
        const errJson = await response.json();
        if (errJson?.error?.message) detail = errJson.error.message;
      } catch {
        // ignore parse error
      }

      if (response.status === 401 || response.status === 403) {
        return {
          status: 401,
          body: {
            error: 'INVALID_CREDENTIALS',
            message: 'AI provider rejected the API key. Please verify NOX_AI_API_KEY on the backend.',
          },
        };
      }
      if (response.status === 429) {
        return {
          status: 429,
          body: {
            error: 'RATE_LIMITED',
            message: 'AI provider rate limit reached. Please wait a moment and retry.',
          },
        };
      }
      return {
        status: 502,
        body: {
          error: 'PROVIDER_ERROR',
          message: detail,
        },
      };
    }

    const data = await response.json();
    const choice = data?.choices?.[0]?.message;
    if (!choice) {
      return {
        status: 502,
        body: {
          error: 'EMPTY_PROVIDER_RESPONSE',
          message: 'AI provider returned an empty response.',
        },
      };
    }

    const toolCalls = Array.isArray(choice.tool_calls)
      ? choice.tool_calls
          .map((tc) => {
            try {
              const name = tc?.function?.name;
              const args = tc?.function?.arguments ? JSON.parse(tc.function.arguments) : {};
              return name ? { name, args } : null;
            } catch {
              return null;
            }
          })
          .filter(Boolean)
      : [];

    return {
      status: 200,
      body: {
        reply: typeof choice.content === 'string' ? choice.content : '',
        toolCalls,
        model: data?.model || model,
      },
    };
  } catch (err) {
    clearTimeout(timeoutId);
    const isAbort = err && err.name === 'AbortError';
    return {
      status: isAbort ? 504 : 502,
      body: {
        error: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
        message: isAbort
          ? 'The AI provider took too long to respond. Please retry.'
          : 'Unable to reach the AI provider. Check network connectivity and try again.',
      },
    };
  }
}
