package com.yblig.jarvis.brain

import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.Calendar

/** Catatan, tugas, belanja, alarm, pengingat, timer, ingatan. Satu file JSON. */
class Store(private val f: File) {
    private var d: JSONObject = try { JSONObject(f.readText()) } catch (e: Exception) { JSONObject() }
    @Synchronized private fun save() { val t = File(f.path + ".tmp"); t.writeText(d.toString()); if (!t.renameTo(f)) f.writeText(d.toString()) }
    private fun arr(k: String): JSONArray = d.optJSONArray(k) ?: JSONArray().also { d.put(k, it) }
    @Synchronized fun list(k: String): List<JSONObject> { val a = arr(k); return (0 until a.length()).map { a.getJSONObject(it) } }
    @Synchronized fun add(k: String, o: JSONObject): JSONObject { val id = d.optInt("seq", 0) + 1; d.put("seq", id); o.put("id", id); if (!o.has("made")) o.put("made", System.currentTimeMillis()); arr(k).put(o); save(); return o }
    @Synchronized fun del(k: String, id: Int): Boolean { val a = arr(k); for (i in 0 until a.length()) if (a.getJSONObject(i).getInt("id") == id) { a.remove(i); save(); return true }; return false }
    @Synchronized fun upd(k: String, id: Int, fn: (JSONObject) -> Unit) { list(k).firstOrNull { it.getInt("id") == id }?.let { fn(it); save() } }
    @Synchronized fun clear(k: String): Int { val n = arr(k).length(); d.put(k, JSONArray()); save(); return n }
    @Synchronized fun clearIf(k: String, p: (JSONObject) -> Boolean): Int { val l = list(k); val keep = l.filterNot(p); d.put(k, JSONArray(keep)); save(); return l.size - keep.size }
    fun get(k: String): String = d.optString("v_$k", "")
    @Synchronized fun put(k: String, v: String) { if (v.isEmpty()) d.remove("v_$k") else d.put("v_$k", v); save() }

    companion object {
        /** Kapan bunyi berikutnya. repeat: "", daily, weekday, weekend, atau "d2" (hari ke-2 = senin) */
        fun next(at: Long, repeat: String, now: Long): Long {
            if (repeat.isEmpty() || at > now && cocok(at, repeat)) return at
            val c = Calendar.getInstance(); c.timeInMillis = at
            var n = 0
            while ((c.timeInMillis <= now || !cocok(c.timeInMillis, repeat)) && n++ < 4000) c.add(Calendar.DAY_OF_YEAR, 1)
            return c.timeInMillis
        }
        private fun cocok(t: Long, r: String): Boolean {
            val h = Calendar.getInstance().apply { timeInMillis = t }.get(Calendar.DAY_OF_WEEK)
            return when { r == "daily" -> true; r == "weekday" -> h in 2..6; r == "weekend" -> h == 1 || h == 7; r.startsWith("d") -> h == r.drop(1).toInt(); else -> true }
        }
    }
}
