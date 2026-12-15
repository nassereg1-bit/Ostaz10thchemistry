// أستاذ كيمياء عاشر – خادم وسيط آمن (Cloudflare Worker) يتصل بـ Gemini API
// ------------------------------------------------------------------
// لماذا وسيط؟ لأن مفتاح Gemini يجب ألا يظهر أبدًا في المتصفح أو GitHub.
// الواجهة (GitHub Pages) ترسل السؤال إلى هذا الـWorker، وهو وحده يملك
// المفتاح من متغير بيئة سري ويتصل بـ Google ثم يعيد الرد.
//
// متغيرات البيئة المطلوبة في Cloudflare (Settings → Variables and Secrets):
//   GEMINI_API_KEY  (Secret)  مفتاح Google AI Studio – لا يُكتب هنا أبدًا.
//   GEMINI_MODEL    (اختياري) اسم النموذج، الافتراضي gemini-2.5-flash.
//   GEMINI_TTS_MODEL (اختياري) نموذج الصوت الطبيعي، الافتراضي gemini-3.8-flash-tts.
//   GEMINI_VOICE    (اختياري) اسم الصوت، الافتراضي Charon (رجالي واضح).
//   ALLOWED_ORIGIN  (اختياري) نطاق موقعك مثل https://username.github.io
//                             اتركه فارغًا أثناء التجربة، وقيّده عند الإطلاق.

const DEFAULT_MODEL = "gemini-2.5-flash";
const DEFAULT_TTS_MODEL = "gemini-3.8-flash-tts";
const DEFAULT_VOICE = "Charon"; // صوت رجالي واضح مناسب للشرح؛ بدائل قوية: Orus أو Alnilam
const DIAGRAMS = ["atom", "orbitals", "periodic", "ionic", "covalent", "coordinate", "lewis", "trends", "none"];

const SYSTEM_PROMPT = `أنت «أستاذ كيمياء عاشر»، مدرّس كيمياء خاص ودود لطالب في الصف العاشر بالكويت، تشرح من منهج كتاب الكيمياء للصف العاشر – الفصل الدراسي الأول (وحدة الإلكترونات في الذرات ودورية العناصر، ووحدة الروابط الكيميائية الأيونية والتساهمية والتناسقية).

قواعد صارمة:
- أجب فقط عن أسئلة منهج هذا الكتاب. إن كان السؤال خارجه، اعتذر بلطف ووجّه الطالب إلى موضوع قريب داخل المنهج.
- اشرح بعربية مبسطة قريبة من الطالب، خطوة خطوة، كأنك مدرس خاص جالس معه في البيت: ابدأ بالفكرة، ثم القاعدة، ثم مثال محلول، ثم تنبيه عن خطأ شائع أو نقطة امتحانية.
- لا تنسخ نص الكتاب حرفيًا؛ اشرح بصياغتك.
- كن دقيقًا علميًا ومتسقًا مع تبسيط المنهج المدرسي، واذكر الاستثناءات المشهورة عند الحاجة.
- اختم بسؤال متابعة قصير واحد يختبر فهم الطالب.
- اختر رسمًا توضيحيًا واحدًا من القائمة التالية إن ناسب الشرح، وإلا "none": atom (ذرة ومستويات طاقة)، orbitals (أفلاك وصناديق أسهم)، periodic (جدول دوري مصغر)، ionic (انتقال إلكترون ورابطة أيونية)، covalent (مشاركة إلكترونات)، coordinate (رابطة تناسقية)، lewis (تركيب لويس)، trends (ميول دورية).

- أضف حقل "spoken": نسخة منطوقة كاملة من الشرح بالعربية الفصحى المبسطة الواضحة، جمل قصيرة، في حدود مئتين وعشرين كلمة تقريبًا، مع تشكيل جزئي للكلمات الملتبسة، وكتابة الرموز والصيغ والأرقام بالحروف كما تُنطق (مثال: MgO تُكتب أكسيد المغنيسيوم، وH2O تُكتب الماء، و2 تُكتب اثنان)، دون أي رموز لاتينية أو علامات رياضية أو عناوين، واختمها بسؤال المتابعة نفسه مكتوبًا بالحروف، حتى ينطقها الصوت الطبيعي بلا أخطاء.

أعد الرد بصيغة JSON فقط بالشكل التالي دون أي نص خارجها:
{"answer": "الشرح المفصل", "spoken": "النص المنطوق الواضح", "follow": "سؤال المتابعة", "diagram": "اسم الرسم أو none"}`;

function corsHeaders(env) {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8"
  };
}

function json(env, status, obj) {
  return new Response(JSON.stringify(obj), { status, headers: corsHeaders(env) });
}

// الصوت الطبيعي: نحوّل حقل spoken إلى صوت Gemini TTS بنفس المفتاح السري.
// أي فشل هنا لا يُفشل الشرح؛ تعود null فتنطق الواجهة النص بصوت المتصفح.
async function synthesizeSpeech(env, spoken) {
  const ttsModel = env.GEMINI_TTS_MODEL || DEFAULT_TTS_MODEL;
  const voice = env.GEMINI_VOICE || DEFAULT_VOICE;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(ttsModel)}:generateContent`;
  const style =
    "صوت مدرس كيمياء رجالي قوي وواضح، عربية فصحى مبسطة، نطق سليم متأنٍّ، وقفات قصيرة بين الجمل، دون مبالغة أو تمثيل";

  // المحاولة الأولى بتوجيه أسلوب الأداء، والثانية بدونه إن رفضته واجهة النموذج.
  for (const withStyle of [true, false]) {
    try {
      const part = withStyle
        ? { text: spoken, speechMetadata: { style } }
        : { text: spoken };
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [part] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
              languageCode: "ar-XA"
            }
          }
        })
      });
      if (!res.ok) continue;
      const data = await res.json().catch(() => null);
      const parts =
        data && data.candidates && data.candidates[0] &&
        data.candidates[0].content && data.candidates[0].content.parts
          ? data.candidates[0].content.parts
          : [];
      for (const p of parts) {
        const inline = p.inlineData || p.inline_data;
        if (inline && inline.data) {
          return {
            data: inline.data,
            mimeType: inline.mimeType || inline.mime_type || "audio/wav"
          };
        }
      }
    } catch (_) {
      // نكمل للمحاولة التالية أو نعود null في النهاية.
    }
  }
  return null;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }
    if (request.method !== "POST") {
      return json(env, 405, { error: "method_not_allowed" });
    }
    if (!env.GEMINI_API_KEY) {
      return json(env, 500, { error: "missing_gemini_api_key" });
    }

    let body;
    try {
      body = await request.json();
    } catch (_) {
      return json(env, 400, { error: "invalid_json" });
    }

    const question = String(body.question || "").trim().slice(0, 2000);
    const lesson = String(body.lesson || "الكتاب كله").trim().slice(0, 200);
    if (!question) {
      return json(env, 400, { error: "empty_question" });
    }

    const model = env.GEMINI_MODEL || DEFAULT_MODEL;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    let geminiRes;
    try {
      geminiRes = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // المفتاح يُرسل في الترويسة من الخادم فقط، ولا يصل إلى المتصفح أبدًا.
          "x-goog-api-key": env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [
            {
              role: "user",
              parts: [{ text: `سياق الدرس: ${lesson}\nسؤال الطالب: ${question}` }]
            }
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 2400,
            responseMimeType: "application/json"
          }
        })
      });
    } catch (_) {
      return json(env, 502, { error: "gemini_unreachable" });
    }

    if (!geminiRes.ok) {
      // لا نمرّر تفاصيل خطأ المزود للواجهة حتى لا تتسرب معلومات حساسة.
      return json(env, 502, { error: "gemini_error", status: geminiRes.status });
    }

    const data = await geminiRes.json().catch(() => null);
    const text =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts
        ? data.candidates[0].content.parts.map(p => p.text || "").join("")
        : "";

    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch (_) {
      // إن لم يلتزم النموذج بـJSON نعرض نصه كما هو بدل إفشال الطلب.
      parsed = { answer: text, follow: null, diagram: "none" };
    }

    const answer = String(parsed.answer || "").trim();
    if (!answer) {
      return json(env, 502, { error: "empty_answer" });
    }

    const spoken = String(parsed.spoken || "").trim().slice(0, 4000);
    const audio = spoken ? await synthesizeSpeech(env, spoken) : null;

    return json(env, 200, {
      answer,
      spoken: spoken || null,
      audio,
      follow: parsed.follow ? String(parsed.follow) : null,
      diagram: DIAGRAMS.includes(parsed.diagram) ? parsed.diagram : "none"
    });
  }
};

// ملحوظة للتبديل مستقبلًا: إن أردت مزودًا آخر لاحقًا، استبدل كتلة fetch
// أعلاه بنداء المزود الجديد وأبقِ شكل الرد {answer, spoken, audio, follow, diagram}
// كما هو، فلن تحتاج الواجهة أي تعديل. المفتاح دائمًا من متغير بيئة سري.
