"use client";
import React, { useState, useEffect, useMemo } from "react";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  LineChart, Line, CartesianGrid, Cell 
} from "recharts";
import { Calendar, MessageSquare, Users, TrendingUp, Search, ListOrdered, Hash } from "lucide-react";

// Add type definitions
interface Message {
  date: string;
  sender: string;
  text: string;
  wordCount: number;
}

interface WordItem {
  word: string;
  count: number;
}

const STOP_WORDS = new Set([
  // Technical & WhatsApp Artifacts (From your list)
  "media", "omitted", "message", "https", "com", "www", "edited", "call", "group", "link",
  
  // English Stop Words (Missing from your previous set)
  "but", "they", "not", "have", "can", "what", "just", "like", "all", "why", "its", "about", 
  "will", "don", "one", "from", "there", "true", "how", "your", "even", "has", "think", 
  "yes", "out", "their", "them", "get", "then", "know", "more", "now", "would", "some", "only", "over",
  "and", "for", "are", "with", "was", "you", "this", "that", "they", "have", "from", "were",
  "been", "into", "does", "did", "doing", "being", "could", "should", "would", "might",
  "must", "each", "other", "such", "which", "when", "where", "who", "whom", "whose",
  "why", "how", "again", "further", "then", "once", "here", "there", "all", "any",
  "both", "each", "few", "more", "most", "other", "some", "such", "no", "nor", "not",
  "only", "own", "same", "so", "than", "too", "very", "just", "but", "do", "does", "doing", "the",
  "our", "after", "well", "really", "still", "much", "got", "going", "need", "use", "make", "start",
  "last", "damn", "want", "well", "probably", "right", "also", "good", "great", "something",
  "people", "time", "way", "back", "see", "come", "look", "take", "give", "find", "think", "know",

  // Roman Urdu / Urdu Conversational (From your list)
  "tha", "nhi", "nai", "tou", "bhai", "nahi", "hain", "kia", "mujhe", "raha", "han", "koi", "bhi",
  "phir", "hoga", "kuch", "thi", "baat", "acha", "mene", "hota", "mere", "pata", "kiya", 
  "abhi", "kya", "wese", "liye", "kar", "gaya", "log", "rha", "pehle", "kisi", "aap", "main",
  "ye", "wo", "hum", "tum", "apna", "apne", "apni", "iska", "uska", "inka", "unka",
  "hai", "hoon", "ho", "hain", "tha", "thi", "thay", "raha", "rahi", "rahay", "krne",
  "ga", "gi", "gay", "gi", "ge", "na", "ne", "ko", "se", "par", "per", "tak", "kiun", "krta",
  
  // New stop words identified from your frequent word list
  "aur", "sir", "time", "people", "really", "hun", "baad", "meri", "based", "ghar", "sab", "got", 
  "hua", "these", "agar", "mera", "his", "kaam", "hoti", "sahi", "aik", "job", "mean", "bata", 
  "him", "bola", "krna", "kahan", "yeh", "agr", "kro", "men", "bas", "wala", "gonna", "hogi", 
  "itna", "hoa", "sirf", "abe", "yaar", "dekh", "krte", "off", "khair", "bro", "literally", "probably",
  "thay", "rakha", "jao", "ao", "jana", "karna", "hua", "hue", "hoye", "kr", "rahy", "rahay",
  
  // Conversational fillers
  "lmao", "yeah", "bruh", "btw", "damn", "well", "literally", "probably", "gonna", "wanna", "gotta",
  
  // Common verbs in Roman Urdu
  "karo", "karein", "karenge", "karna", "karay", "kiya", "krtay", "krti", "krta", "krty",
  "de", "do", "day", "dy", "lo", "lay", "ly", "ja", "jay", "jao", "ao", "aao",
  
  // Pronouns and common particles
  "us", "is", "in", "un", "inn", "unn", "es", "os", "jin", "jinho", "jis", "jinhonay",
  "ne", "ny", "nay", "nye", "ko", "sy", "sey", "say", "py", "pey", "pay", "py", "pr"
]);

export default function ChatDashboard() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateRange, setDateRange] = useState({ start: "", end: "" });
  const [topWordsLimit, setTopWordsLimit] = useState(50);
  const [selectedUser, setSelectedUser] = useState("All");
  const [userWordsLimit, setUserWordsLimit] = useState(50);

  useEffect(() => {
    fetch("/chat.txt")
      .then((res) => res.text())
      .then((text) => {
        const lines = text.split("\n");
        // Regex matches: 15/04/2024, 8:34 pm - Ammar: Message
        const regex = /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s\d{1,2}:\d{2}\s(?:am|pm)\s-\s(.*?):\s(.*)$/i;
        
        const parsed: Message[] = [];
        let currentSender = "";
        let currentDate = "";

        lines.forEach((line) => {
          const cleanLine = line.trim();
          if (!cleanLine) return;
          const match = cleanLine.match(regex);
          
          if (match) {
            currentDate = match[1];
            currentSender = match[2];
            const msgBody = match[3];
            parsed.push({
              date: currentDate,
              sender: currentSender,
              text: msgBody,
              wordCount: msgBody.split(/\s+/).filter(w => w.length > 0).length
            });
          } else if (currentSender && parsed.length > 0) {
            const lastMsg = parsed[parsed.length - 1];
            lastMsg.text += " " + cleanLine;
            lastMsg.wordCount += cleanLine.split(/\s+/).filter(w => w.length > 0).length;
          }
        });
        setMessages(parsed);
      });
  }, []);

  const filteredData = useMemo(() => {
    return messages.filter((m) => {
      const matchesSearch = m.text.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDate = (!dateRange.start || m.date >= dateRange.start) &&
                          (!dateRange.end || m.date <= dateRange.end);
      return matchesSearch && matchesDate;
    });
  }, [messages, searchTerm, dateRange]);

  const analytics = useMemo(() => {
    const userStats: Record<string, { count: number; words: number }> = {};
    const dateMap: Record<string, number> = {};
    const globalWordMap: Record<string, number> = {};
    const individualWordMaps: Record<string, Record<string, number>> = {};
    let totalWords = 0;

    filteredData.forEach((m) => {
      // Initialize user maps
      if (!userStats[m.sender]) {
        userStats[m.sender] = { count: 0, words: 0 };
        individualWordMaps[m.sender] = {};
      }

      userStats[m.sender].count += 1;
      userStats[m.sender].words += m.wordCount;
      totalWords += m.wordCount;
      dateMap[m.date] = (dateMap[m.date] || 0) + 1;

      // IMPROVED: Split by whitespace and punctuation, but keep words intact
      // First, replace common punctuation with spaces
      let cleanText = m.text.toLowerCase();
      
      // Remove common punctuation that attaches to words
      cleanText = cleanText.replace(/[.,!?;:()\[\]{}'""`~@#$%^&*+=<>\\/|]/g, ' ');
      
      // Split by whitespace
      const rawWords = cleanText.split(/\s+/);
      
      rawWords.forEach((w: string) => {
        // Trim any remaining punctuation
        w = w.trim();
        
        // Filter criteria:
        // 1. Word length > 2 characters
        // 2. Not in stop words
        // 3. Not a number
        // 4. Contains at least one letter (alphabet character)
        if (w.length > 2 && 
            !STOP_WORDS.has(w) && 
            !/^\d+$/.test(w) &&
            /[a-zA-Z]/i.test(w)) {  // Must contain at least one letter
          
          globalWordMap[w] = (globalWordMap[w] || 0) + 1;
          individualWordMaps[m.sender][w] = (individualWordMaps[m.sender][w] || 0) + 1;
        }
      });
    });

    // Convert maps to arrays for the charts
    const userChart = Object.entries(userStats).map(([name, data]) => ({ 
      name, 
      count: data.count, 
      wordTotal: data.words 
    }));
    
    const timelineChart = Object.keys(dateMap).map(k => ({ date: k, messages: dateMap[k] }));
    
    const getTopWords = (map: Record<string, number>, limit: number): WordItem[] => 
      Object.entries(map)
        .sort(([, a], [, b]) => b - a)
        .slice(0, limit)
        .map(([word, count]) => ({ word, count }));

    return { 
      userChart, 
      timelineChart, 
      globalTopWords: getTopWords(globalWordMap, topWordsLimit),
      totalWords,
      userTopWords: selectedUser !== "All" ? getTopWords(individualWordMaps[selectedUser] || {}, userWordsLimit) : []
    };
  }, [filteredData, topWordsLimit, selectedUser, userWordsLimit]);

  // Debug: Log stop words that are still appearing
  useEffect(() => {
    if (analytics.globalTopWords.length > 0) {
      const stopWordsFound = analytics.globalTopWords
        .filter(item => STOP_WORDS.has(item.word))
        .map(item => item.word);
      if (stopWordsFound.length > 0) {
        console.warn('Stop words still appearing:', stopWordsFound);
      }
    }
  }, [analytics.globalTopWords]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-200 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Chat Analytics Engine</h1>
            <p className="text-slate-500 text-sm">Deep dive into conversation patterns</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                className="pl-9 p-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500" 
                placeholder="Search messages..."
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <input type="date" className="p-2 border border-slate-200 rounded-lg text-sm" onChange={(e) => setDateRange({...dateRange, start: e.target.value})} />
            <input type="date" className="p-2 border border-slate-200 rounded-lg text-sm" onChange={(e) => setDateRange({...dateRange, end: e.target.value})} />
          </div>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={<MessageSquare />} label="Messages" value={filteredData.length} color="text-blue-600" bg="bg-blue-50" />
          <StatCard icon={<Users />} label="Participants" value={analytics.userChart.length} color="text-emerald-600" bg="bg-emerald-50" />
          <StatCard icon={<TrendingUp />} label="Word Count" value={analytics.totalWords} color="text-violet-600" bg="bg-violet-50" />
          <StatCard icon={<Calendar />} label="Active Days" value={analytics.timelineChart.length} color="text-orange-600" bg="bg-orange-50" />
        </div>

        {/* User Statistics Table */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <ListOrdered size={18}/> User Performance Metrics
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-slate-400 border-b border-slate-100">
                  <th className="pb-3 font-medium">Participant</th>
                  <th className="pb-3 font-medium text-center">Messages</th>
                  <th className="pb-3 font-medium text-center">Total Words</th>
                  <th className="pb-3 font-medium text-center">Avg Words/Msg</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {analytics.userChart.sort((a,b) => b.count - a.count).map((user) => (
                  <tr key={user.name} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 font-semibold text-slate-700">{user.name}</td>
                    <td className="py-3 text-center text-slate-600">{user.count}</td>
                    <td className="py-3 text-center text-slate-600">{user.wordTotal.toLocaleString()}</td>
                    <td className="py-3 text-center font-mono text-indigo-600">{(user.wordTotal / user.count).toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Timeline Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Calendar size={18}/> Message Timeline
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.timelineChart}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="messages" stroke="#6366f1" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Global Word Analysis - Top Words Counter */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Hash size={18}/> Top Words Counter
            </h3>
            <div className="flex gap-2">
              {[10, 30, 50, 100, 200, 300].map(limit => (
                <button 
                  key={limit}
                  onClick={() => setTopWordsLimit(limit)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${topWordsLimit === limit ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  Top {limit}
                </button>
              ))}
            </div>
          </div>
          
          {/* Grid Layout for Top Words */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {analytics.globalTopWords.map((item: WordItem, i: number) => (
              <div key={i} className="group relative bg-gradient-to-br from-slate-50 to-white border border-slate-200 rounded-xl p-3 hover:shadow-md hover:border-indigo-200 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 font-medium text-sm truncate" title={item.word}>
                    {item.word}
                  </span>
                  <span className="ml-2 text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                    {item.count.toLocaleString()}
                  </span>
                </div>
                <div className="mt-1">
                  <div className="w-full bg-slate-100 rounded-full h-1">
                    <div 
                      className="bg-indigo-500 h-1 rounded-full transition-all duration-300"
                      style={{ width: `${(item.count / (analytics.globalTopWords[0]?.count || 1)) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {analytics.globalTopWords.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              No words found. Try adjusting filters or check your data.
            </div>
          )}
        </div>

        {/* User Top Words Breakdown */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Users size={18}/> User Top Words Breakdown
            </h3>
            <div className="flex gap-3">
              <select 
                className="px-3 py-1 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
              >
                <option value="All">Select User</option>
                {analytics.userChart.map(u => <option key={u.name} value={u.name}>{u.name}</option>)}
              </select>
              {selectedUser !== "All" && (
                <div className="flex gap-2">
                  {[10, 30, 50, 100, 200, 300].map(limit => (
                    <button 
                      key={limit}
                      onClick={() => setUserWordsLimit(limit)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${userWordsLimit === limit ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                    >
                      Top {limit}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          {selectedUser === "All" ? (
            <div className="text-center py-12 text-slate-400">
              Select a user to see their top words breakdown
            </div>
          ) : (
            <>
              <div className="mb-4 p-3 bg-indigo-50 rounded-lg">
                <span className="text-sm font-medium text-indigo-900">Showing top {userWordsLimit} words for: </span>
                <span className="text-sm font-bold text-indigo-700">{selectedUser}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                {analytics.userTopWords.map((item: WordItem, i: number) => (
                  <div key={i} className="group relative bg-gradient-to-br from-slate-50 to-white border border-slate-200 rounded-xl p-3 hover:shadow-md hover:border-indigo-200 transition-all duration-200">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-700 font-medium text-sm truncate" title={item.word}>
                        {item.word}
                      </span>
                      <span className="ml-2 text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                        {item.count.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-1">
                      <div className="w-full bg-slate-100 rounded-full h-1">
                        <div 
                          className="bg-indigo-500 h-1 rounded-full transition-all duration-300"
                          style={{ width: `${(item.count / (analytics.userTopWords[0]?.count || 1)) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {analytics.userTopWords.length === 0 && (
                <div className="text-center py-12 text-slate-400">
                  No words found for this user. Try adjusting filters.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color, bg }: any) {
  return (
    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
      <div className={`${bg} ${color} p-3 rounded-xl`}>
        {React.cloneElement(icon, { size: 22 })}
      </div>
      <div>
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="text-xl font-bold text-slate-800">{value.toLocaleString()}</p>
      </div>
    </div>
  );
}