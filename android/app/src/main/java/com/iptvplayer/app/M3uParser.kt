package com.iptvplayer.app

import java.net.URLDecoder

data class Channel(
    val id: Int,
    val name: String,
    val logo: String,
    val group: String,
    val url: String,
    val userAgent: String? = null,
    val referrer: String? = null,
)

/**
 * Reads an M3U playlist. Each channel is two lines:
 *   #EXTINF:-1 tvg-logo="..." group-title="News",Channel Name
 *   http://link-to-the-stream
 */
object M3uParser {
    private val attrRe = Regex("""([\w-]+)="([^"]*)"""")
    private val schemeRe = Regex("""^[a-zA-Z][a-zA-Z0-9+.-]*://""")

    /** True if the text is a single HLS stream rather than a list of channels. */
    fun isStream(text: String): Boolean =
        text.contains("#EXT-X-TARGETDURATION") || text.contains("#EXT-X-STREAM-INF") ||
            text.contains("#EXT-X-MEDIA-SEQUENCE")

    fun parse(text: String): List<Channel> {
        val out = ArrayList<Channel>()
        var name = ""
        var logo = ""
        var group = ""
        var ua: String? = null
        var ref: String? = null

        for (raw in text.removePrefix("﻿").lineSequence()) {
            val line = raw.trim()
            when {
                line.isEmpty() -> Unit
                line.startsWith("#EXTINF", ignoreCase = true) -> {
                    val matches = attrRe.findAll(line).toList()
                    val attrs = matches.associate { it.groupValues[1].lowercase() to it.groupValues[2] }
                    val attrEnd = matches.lastOrNull()?.range?.last?.plus(1) ?: 0
                    val comma = line.indexOf(',', attrEnd)
                    name = if (comma >= 0) line.substring(comma + 1).trim() else ""
                    if (name.isEmpty()) name = attrs["tvg-name"].orEmpty()
                    logo = attrs["tvg-logo"] ?: attrs["logo"] ?: ""
                    group = attrs["group-title"].orEmpty()
                    (attrs["http-user-agent"] ?: attrs["user-agent"])?.let { ua = it }
                    (attrs["http-referrer"] ?: attrs["referrer"])?.let { ref = it }
                }
                line.startsWith("#EXTGRP:", ignoreCase = true) -> group = line.substring(8).trim()
                line.startsWith("#EXTVLCOPT:", ignoreCase = true) -> {
                    val opt = line.substring(11)
                    val eq = opt.indexOf('=')
                    if (eq > 0) {
                        val v = opt.substring(eq + 1).trim()
                        when (opt.substring(0, eq).trim().lowercase()) {
                            "http-user-agent" -> ua = v
                            "http-referrer", "http-referer" -> ref = v
                        }
                    }
                }
                line.startsWith("#") -> Unit // other tags are ignored
                schemeRe.containsMatchIn(line) -> {
                    var url = line
                    // Kodi-style headers: http://x/stream.m3u8|User-Agent=abc&Referer=def
                    val pipe = url.indexOf('|')
                    if (pipe > 0) {
                        for (kv in url.substring(pipe + 1).split('&')) {
                            val i = kv.indexOf('=')
                            if (i <= 0) continue
                            val v = decode(kv.substring(i + 1))
                            when (kv.substring(0, i).trim().lowercase()) {
                                "user-agent" -> ua = v
                                "referer", "referrer" -> ref = v
                            }
                        }
                        url = url.substring(0, pipe)
                    }
                    val n = name.ifEmpty { url.substringAfterLast('/').ifEmpty { url } }
                    out += Channel(out.size, n, logo, group.ifEmpty { "Other" }, url, ua, ref)
                    name = ""; logo = ""; group = ""; ua = null; ref = null
                }
            }
        }
        return out
    }

    private fun decode(s: String): String =
        try { URLDecoder.decode(s, "UTF-8") } catch (e: Exception) { s }
}
