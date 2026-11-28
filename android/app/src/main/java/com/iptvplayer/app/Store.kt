package com.iptvplayer.app

import android.content.Context
import java.io.File

/** Remembers the playlist, where it came from, and favourite channels. */
class Store(context: Context) {
    private val prefs = context.getSharedPreferences("iptv", Context.MODE_PRIVATE)
    private val playlistFile = File(context.filesDir, "playlist.m3u")

    val favorites: MutableSet<String> = prefs.getStringSet("favs", emptySet())!!.toMutableSet()

    fun toggleFavorite(url: String): Boolean {
        val nowOn = if (favorites.remove(url)) false else favorites.add(url)
        prefs.edit().putStringSet("favs", HashSet(favorites)).apply()
        return nowOn
    }

    var lastUrl: String?
        get() = prefs.getString("lastUrl", null)
        set(v) = prefs.edit().putString("lastUrl", v).apply()

    fun savePlaylist(text: String) = playlistFile.writeText(text)
    fun loadPlaylist(): String? = if (playlistFile.exists()) playlistFile.readText() else null
    fun clearPlaylist() { playlistFile.delete(); lastUrl = null }
}

/** The channels the player can flip through (the list you were looking at). */
object Session {
    var queue: List<Channel> = emptyList()
}

const val DEFAULT_USER_AGENT = "VLC/3.0.20 LibVLC/3.0.20"
