import { useRef, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquare, X, Send, Sparkles, ArrowUpRight } from "lucide-react";
import { chatbotAPI } from "../services/api";
import { formatVND, resolveImageUrl } from "../utils/format";

const INITIAL_MESSAGE = {
  role: "assistant",
  content:
    "Xin chào! Mình là trợ lý tư vấn của Atelier Noir. Bạn đang tìm Mũ, Ví da hay Nịt theo tầm giá hoặc phong cách nào?",
  suggested_products: [],
  quick_replies: [
    "Gợi ý ví da thật dưới 2 triệu",
    "Thắt lưng phối với suit",
    "Các mẫu mũ nổi bật",
  ],
};

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  const sendMessage = async (textToSend) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || typing) return;

    const userMsg = { role: "user", content: clean };
    const nextHistory = messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setTyping(true);

    try {
      const { data } = await chatbotAPI.sendMessage(clean, nextHistory);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
          suggested_products: data.suggested_products || [],
          quick_replies: data.quick_replies || [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Xin lỗi, trợ lý đang tạm gián đoạn kết nối. Bạn vui lòng thử lại sau giây lát nhé!",
          suggested_products: [],
        },
      ]);
    } finally {
      setTyping(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 24 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="mb-3 flex h-[520px] w-[350px] flex-col overflow-hidden rounded-2xl border border-gold/30 bg-cream shadow-2xl sm:w-[390px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-noir px-5 py-4 text-cream">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold/15 text-gold">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-serif text-sm font-semibold tracking-wide text-gold">
                    Atelier Noir Concierge
                  </p>
                  <p className="text-[11px] text-cream/65">
                    Tư vấn Mũ • Ví da • Thắt lưng 24/7
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-full p-1.5 text-cream/70 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 space-y-3.5 overflow-y-auto p-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "rounded-br-sm bg-noir text-cream"
                        : "rounded-bl-sm border border-noir/10 bg-white text-noir"
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Product Recommendation Cards */}
                  {msg.suggested_products?.length > 0 && (
                    <div className="mt-2 w-full space-y-2">
                      {msg.suggested_products.map((prod) => (
                        <button
                          key={prod.id}
                          onClick={() => {
                            setOpen(false);
                            navigate(`/product/${prod.slug}`);
                          }}
                          className="flex w-full items-center gap-3 rounded-xl border border-noir/10 bg-white p-2 text-left transition hover:border-gold"
                        >
                          <img
                            src={resolveImageUrl(prod.image_url)}
                            alt={prod.name}
                            className="h-12 w-12 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-noir">
                              {prod.name}
                            </p>
                            <p className="text-[11px] font-bold text-leather">
                              {formatVND(prod.price)}
                            </p>
                          </div>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-gold" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Quick Replies */}
                  {msg.role === "assistant" &&
                    idx === messages.length - 1 &&
                    msg.quick_replies?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {msg.quick_replies.map((qr) => (
                          <button
                            key={qr}
                            onClick={() => sendMessage(qr)}
                            className="rounded-full border border-leather/30 bg-cream-warm px-2.5 py-1 text-[11px] font-medium text-leather transition hover:bg-noir hover:text-gold"
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              ))}

              {/* Typing Indicator */}
              {typing && (
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-noir/10 bg-white px-4 py-3 w-fit">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 0.7, repeat: Infinity, delay: dot * 0.15 }}
                      className="h-1.5 w-1.5 rounded-full bg-leather"
                    />
                  ))}
                  <span className="ml-1 text-[11px] text-noir/50">đang nhập...</span>
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 border-t border-noir/10 bg-white p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Hỏi về Mũ, Ví da, Nịt, tầm giá..."
                className="flex-1 rounded-xl border border-noir/10 bg-cream px-3.5 py-2 text-xs text-noir outline-none focus:border-gold"
              />
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="submit"
                disabled={!input.trim() || typing}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-noir text-gold transition hover:bg-leather disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </motion.button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <motion.button
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => setOpen((v) => !v)}
        className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/40 bg-noir text-gold shadow-gold transition hover:bg-noir-soft"
        aria-label="Mở trợ lý ảo"
      >
        {open ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
      </motion.button>
    </div>
  );
}
