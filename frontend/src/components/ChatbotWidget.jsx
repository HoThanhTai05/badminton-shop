import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquare, X, Send, Sparkles, Bot, ArrowUpRight } from "lucide-react";
import { chatbotAPI } from "../services/api";
import { formatVND, resolveImageUrl } from "../utils/format";

const DEFAULT_WELCOME = {
  role: "assistant",
  content:
    "Xin chào! Mình là trợ lý AI của **SmashPro Badminton** 🏸. Bạn cần tư vấn chọn **vợt cầu lông** (3U/4U, công hay thủ), **giày cầu lông**, hay **cước đan vợt** theo ngân sách? Cứ nhắn mình nhé!",
  products: [],
};

const INITIAL_QUICK_REPLIES = [
  "Tư vấn vợt Yonex 4U thiên công",
  "Vợt cầu lông cho người mới dưới 2 triệu",
  "Giày cầu lông Yonex 65Z3",
  "Gợi ý cước đan vợt & quấn cán",
];

function getOrCreateSessionId() {
  let sid = localStorage.getItem("smashpro_chat_session");
  if (!sid) {
    sid = `sp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem("smashpro_chat_session", sid);
  }
  return sid;
}

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState(getOrCreateSessionId);
  const [messages, setMessages] = useState([DEFAULT_WELCOME]);
  const [quickReplies, setQuickReplies] = useState(INITIAL_QUICK_REPLIES);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (open && !historyLoaded) {
      setHistoryLoaded(true);
      chatbotAPI
        .getHistory(sessionId)
        .then(({ data }) => {
          if (Array.isArray(data) && data.length > 0) {
            setMessages(
              data.map((m) => ({
                role: m.sender,
                content: m.content,
                products: [],
              }))
            );
          }
        })
        .catch(() => {});
    }
  }, [open, historyLoaded, sessionId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const sendText = async (text) => {
    const clean = text.trim();
    if (!clean || loading) return;

    const historyPayload = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, { role: "user", content: clean, products: [] }]);
    setInput("");
    setLoading(true);

    try {
      const { data } = await chatbotAPI.sendMessage(clean, sessionId, historyPayload);
      if (data.session_id && data.session_id !== sessionId) {
        localStorage.setItem("smashpro_chat_session", data.session_id);
        setSessionId(data.session_id);
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
          products: data.suggested_products || [],
        },
      ]);
      if (data.quick_replies?.length) {
        setQuickReplies(data.quick_replies);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Xin lỗi, trợ lý đang tạm gián đoạn kết nối. Bạn thử gửi lại sau giây lát nhé!",
          products: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="mb-3 flex h-[520px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-navy px-4 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neon text-navy">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-extrabold">
                    <span>SmashPro AI Coach</span>
                    <Sparkles className="h-3.5 w-3.5 text-neon" />
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Tư vấn vợt &amp; giày cầu lông 24/7
                  </div>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "rounded-br-sm bg-navy text-white"
                        : "rounded-bl-sm border border-slate-200 bg-white text-slate-800 shadow-sm"
                    }`}
                  >
                    {msg.content.replace(/\*\*/g, "")}
                  </div>

                  {msg.products?.length > 0 && (
                    <div className="mt-2 w-full space-y-2">
                      {msg.products.map((p) => (
                        <Link
                          key={p.id}
                          to={`/product/${p.slug}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition hover:border-navy"
                        >
                          <img
                            src={resolveImageUrl(p.image_url)}
                            alt={p.name}
                            className="h-12 w-12 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-navy">{p.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {p.brand_name} • {p.sample_variant || p.category_name}
                            </p>
                            <p className="text-xs font-extrabold text-sport">
                              Từ {formatVND(p.min_price)}
                            </p>
                          </div>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-neon-dark" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-neon-dark [animation-delay:0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-neon-dark [animation-delay:0.3s]" />
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Quick replies */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2">
              {quickReplies.map((qr) => (
                <button
                  key={qr}
                  type="button"
                  onClick={() => sendText(qr)}
                  className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-navy hover:bg-navy hover:text-neon"
                >
                  {qr}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendText(input);
              }}
              className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Hỏi về vợt 3U/4U, giày, giá..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-navy focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-neon transition hover:bg-neon hover:text-navy disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-neon shadow-sport ring-2 ring-neon/50 transition hover:scale-105 hover:bg-navy-soft"
        title="Trợ lý AI tư vấn cầu lông"
      >
        {open ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
      </button>
    </div>
  );
}
