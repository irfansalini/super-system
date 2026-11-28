package com.iptvplayer.app

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.text.InputType
import android.view.Menu
import android.view.MenuItem
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.isVisible
import androidx.core.widget.doAfterTextChanged
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.LinearLayoutManager
import com.google.android.material.chip.Chip
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.iptvplayer.app.databinding.ActivityMainBinding
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.IOException
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

class MainActivity : AppCompatActivity() {

    private lateinit var b: ActivityMainBinding
    private lateinit var store: Store
    private lateinit var adapter: ChannelAdapter

    private var all: List<Channel> = emptyList()
    private var visible: List<Channel> = emptyList()
    private var groupFilter: String? = null // null = all groups

    private val http = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .build()

    private val pickFile = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        uri?.let { loadFromUri(it) }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        b = ActivityMainBinding.inflate(layoutInflater)
        setContentView(b.root)
        setSupportActionBar(b.toolbar)
        store = Store(this)

        adapter = ChannelAdapter(store.favorites, ::openChannel, ::channelOptions, ::toggleFavorite)
        b.list.layoutManager = LinearLayoutManager(this)
        b.list.adapter = adapter

        b.search.doAfterTextChanged { applyFilter() }
        b.groups.setOnCheckedStateChangeListener { group, ids ->
            groupFilter = ids.firstOrNull()?.let { group.findViewById<Chip>(it)?.tag as String? }
            applyFilter()
        }
        b.btnFile.setOnClickListener { pickFile.launch(arrayOf("*/*")) }
        b.btnUrl.setOnClickListener { askForUrl() }
        b.btnPaste.setOnClickListener { askForPaste() }
        b.btnXtream.setOnClickListener { askForXtream() }

        if (savedInstanceState == null && handleIntent(intent)) {
            showChannels()
        } else {
            lifecycleScope.launch {
                val saved = withContext(Dispatchers.IO) { store.loadPlaylist() }
                if (saved != null) setPlaylist(saved, save = false, announce = false) else showChannels()
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleIntent(intent)
    }

    override fun onResume() {
        super.onResume()
        // Favourites may have changed elsewhere; refresh stars.
        if (all.isNotEmpty()) applyFilter()
    }

    private fun handleIntent(i: Intent?): Boolean {
        when (i?.action) {
            Intent.ACTION_VIEW -> i.data?.let { loadFromUri(it); return true }
            Intent.ACTION_SEND -> i.getStringExtra(Intent.EXTRA_TEXT)?.let { handleText(it); return true }
        }
        return false
    }

    // ---------------- Menu ----------------

    override fun onCreateOptionsMenu(menu: Menu): Boolean {
        menuInflater.inflate(R.menu.menu_main, menu)
        return true
    }

    override fun onPrepareOptionsMenu(menu: Menu): Boolean {
        menu.findItem(R.id.action_refresh).isVisible = store.lastUrl != null
        menu.findItem(R.id.action_clear).isVisible = all.isNotEmpty()
        return super.onPrepareOptionsMenu(menu)
    }

    override fun onOptionsItemSelected(item: MenuItem): Boolean {
        when (item.itemId) {
            R.id.action_file -> pickFile.launch(arrayOf("*/*"))
            R.id.action_url -> askForUrl()
            R.id.action_paste -> askForPaste()
            R.id.action_xtream -> askForXtream()
            R.id.action_refresh -> store.lastUrl?.let { loadFromUrl(it) }
            R.id.action_help -> showHelp()
            R.id.action_clear -> MaterialAlertDialogBuilder(this)
                .setMessage(R.string.confirm_clear)
                .setPositiveButton(R.string.remove) { _, _ ->
                    store.clearPlaylist(); all = emptyList(); showChannels()
                }
                .setNegativeButton(android.R.string.cancel, null)
                .show()
            else -> return super.onOptionsItemSelected(item)
        }
        return true
    }

    // ---------------- Loading playlists ----------------

    private suspend fun setPlaylist(text: String, save: Boolean, announce: Boolean = true) {
        val list = withContext(Dispatchers.Default) { M3uParser.parse(text) }
        if (list.isEmpty()) {
            if (announce) alert(getString(R.string.no_channels))
            if (all.isEmpty()) showChannels()
            return
        }
        if (save) withContext(Dispatchers.IO) { store.savePlaylist(text) }
        all = list
        b.search.setText("")
        showChannels()
        if (announce) toast(getString(R.string.loaded_n, list.size))
    }

    private fun loadFromUri(uri: Uri) {
        if (uri.scheme == "http" || uri.scheme == "https") { loadFromUrl(uri.toString()); return }
        lifecycleScope.launch {
            setLoading(true)
            try {
                val text = withContext(Dispatchers.IO) {
                    contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
                        ?: throw IOException("can't open file")
                }
                if (M3uParser.isStream(text)) {
                    alert(getString(R.string.file_is_stream))
                } else {
                    store.lastUrl = null
                    setPlaylist(text, save = true)
                }
            } catch (e: Exception) {
                alert(getString(R.string.cant_read_file, e.message ?: e.javaClass.simpleName))
            } finally {
                setLoading(false)
            }
        }
    }

    /** Downloads a link. If it's a playlist, shows the channels; if it's a single stream, plays it. */
    private fun loadFromUrl(input: String) {
        val url = input.trim().let { if (!it.contains("://")) "http://$it" else it }
        lifecycleScope.launch {
            setLoading(true)
            try {
                val text: String? = withContext(Dispatchers.IO) {
                    val req = Request.Builder().url(url).header("User-Agent", DEFAULT_USER_AGENT).build()
                    http.newCall(req).execute().use { resp ->
                        if (!resp.isSuccessful) throw IOException("the server answered HTTP ${resp.code}")
                        val head = resp.peekBody(4096).string().trimStart('﻿', ' ', '\r', '\n', '\t')
                        // Not text starting with "#"? Then it's video, not a list.
                        if (!head.startsWith("#")) null else resp.body!!.string()
                    }
                }
                if (text == null || M3uParser.isStream(text)) {
                    playSingle(url)
                } else {
                    store.lastUrl = url
                    setPlaylist(text, save = true)
                }
            } catch (e: Exception) {
                alert(getString(R.string.cant_download, e.message ?: e.javaClass.simpleName))
            } finally {
                setLoading(false)
            }
        }
    }

    /** Pasted or shared text: a full playlist, one link, or several links. */
    private fun handleText(raw: String) {
        val text = raw.trim()
        if (text.contains("#EXTINF", ignoreCase = true)) {
            lifecycleScope.launch { store.lastUrl = null; setPlaylist(text, save = true) }
            return
        }
        val urls = text.split(Regex("\\s+")).filter { it.contains("://") }
        when {
            urls.isEmpty() -> alert(getString(R.string.not_a_playlist))
            urls.size == 1 -> loadFromUrl(urls[0])
            else -> lifecycleScope.launch {
                store.lastUrl = null
                setPlaylist(urls.joinToString("\n") { "#EXTINF:-1,${it.substringAfterLast('/')}\n$it" }, save = true)
            }
        }
    }

    // ---------------- Dialogs ----------------

    private fun field(hint: String, value: String = "", type: Int = InputType.TYPE_CLASS_TEXT): EditText =
        EditText(this).apply {
            this.hint = hint
            setText(value)
            inputType = type
            setSingleLine(type and InputType.TYPE_TEXT_FLAG_MULTI_LINE == 0)
        }

    private fun container(vararg fields: EditText) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        val pad = (20 * resources.displayMetrics.density).toInt()
        setPadding(pad, pad / 2, pad, 0)
        fields.forEach { addView(it) }
    }

    private fun askForUrl() {
        val f = field("https://example.com/playlist.m3u", store.lastUrl.orEmpty(),
            InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI)
        MaterialAlertDialogBuilder(this)
            .setTitle(R.string.open_link)
            .setMessage(R.string.open_link_help)
            .setView(container(f))
            .setPositiveButton(R.string.load) { _, _ ->
                f.text.toString().takeIf { it.isNotBlank() }?.let { loadFromUrl(it) }
            }
            .setNegativeButton(android.R.string.cancel, null)
            .show()
    }

    private fun askForPaste() {
        val clip = (getSystemService(CLIPBOARD_SERVICE) as ClipboardManager)
            .primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(this)?.toString().orEmpty()
        val f = field(getString(R.string.paste_hint), clip,
            InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE).apply {
            minLines = 4; maxLines = 8
        }
        MaterialAlertDialogBuilder(this)
            .setTitle(R.string.paste)
            .setView(container(f))
            .setPositiveButton(R.string.load) { _, _ ->
                f.text.toString().takeIf { it.isNotBlank() }?.let { handleText(it) }
            }
            .setNegativeButton(android.R.string.cancel, null)
            .show()
    }

    private fun askForXtream() {
        val server = field(getString(R.string.xtream_server), type = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI)
        val user = field(getString(R.string.xtream_user))
        val pass = field(getString(R.string.xtream_pass), type = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD)
        MaterialAlertDialogBuilder(this)
            .setTitle(R.string.xtream)
            .setMessage(R.string.xtream_help)
            .setView(container(server, user, pass))
            .setPositiveButton(R.string.load) { _, _ ->
                val s = server.text.toString().trim().trimEnd('/')
                if (s.isEmpty() || user.text.isBlank()) return@setPositiveButton
                val base = if (s.contains("://")) s else "http://$s"
                fun enc(v: String) = URLEncoder.encode(v.trim(), "UTF-8")
                loadFromUrl("$base/get.php?username=${enc(user.text.toString())}&password=${enc(pass.text.toString())}&type=m3u_plus&output=ts")
            }
            .setNegativeButton(android.R.string.cancel, null)
            .show()
    }

    private fun channelOptions(c: Channel) {
        MaterialAlertDialogBuilder(this)
            .setTitle(c.name)
            .setItems(arrayOf(getString(R.string.copy_link), getString(R.string.open_other_app))) { _, which ->
                when (which) {
                    0 -> {
                        (getSystemService(CLIPBOARD_SERVICE) as ClipboardManager)
                            .setPrimaryClip(ClipData.newPlainText("stream", c.url))
                        toast(getString(R.string.copied))
                    }
                    1 -> try {
                        startActivity(Intent.createChooser(
                            Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse(c.url), "video/*"), c.name))
                    } catch (e: Exception) {
                        toast(getString(R.string.no_other_app))
                    }
                }
            }
            .show()
    }

    private fun showHelp() {
        MaterialAlertDialogBuilder(this)
            .setTitle(R.string.help_title)
            .setMessage(R.string.help_text)
            .setPositiveButton(android.R.string.ok, null)
            .show()
    }

    // ---------------- Channel list ----------------

    private fun showChannels() {
        val has = all.isNotEmpty()
        b.content.isVisible = has
        b.empty.isVisible = !has
        buildGroups()
        applyFilter()
        invalidateOptionsMenu()
    }

    private fun buildGroups() {
        b.groups.removeAllViews()
        groupFilter = null
        if (all.isEmpty()) return
        val groups = all.map { it.group }.distinct().sortedWith(String.CASE_INSENSITIVE_ORDER)
        addChip(getString(R.string.all_n, all.size), null, checked = true)
        addChip(getString(R.string.favourites), FAV)
        groups.forEach { addChip(it, it) }
    }

    private fun addChip(label: String, tag: String?, checked: Boolean = false) {
        val chip = layoutInflater.inflate(R.layout.item_chip, b.groups, false) as Chip
        chip.id = android.view.View.generateViewId()
        chip.text = label
        chip.tag = tag
        b.groups.addView(chip)
        if (checked) chip.isChecked = true
    }

    private fun applyFilter() {
        val q = b.search.text?.toString()?.trim()?.lowercase().orEmpty()
        val g = groupFilter
        visible = all.filter { c ->
            val groupOk = when (g) {
                null -> true
                FAV -> c.url in store.favorites
                else -> c.group == g
            }
            groupOk && (q.isEmpty() || c.name.lowercase().contains(q))
        }
        adapter.submit(visible)
        b.noMatch.isVisible = all.isNotEmpty() && visible.isEmpty()
        b.noMatch.setText(if (g == FAV && q.isEmpty()) R.string.no_favourites else R.string.no_match)
        supportActionBar?.subtitle = if (all.isEmpty()) null else getString(R.string.n_channels, visible.size)
    }

    private fun toggleFavorite(c: Channel) {
        store.toggleFavorite(c.url)
        if (groupFilter == FAV) applyFilter()
    }

    private fun openChannel(c: Channel) {
        Session.queue = visible
        startActivity(Intent(this, PlayerActivity::class.java)
            .putExtra(PlayerActivity.EXTRA_INDEX, visible.indexOf(c).coerceAtLeast(0)))
    }

    private fun playSingle(url: String) {
        Session.queue = listOf(Channel(0, url.substringAfterLast('/').ifEmpty { url }, "", "Link", url))
        startActivity(Intent(this, PlayerActivity::class.java).putExtra(PlayerActivity.EXTRA_INDEX, 0))
    }

    // ---------------- Helpers ----------------

    private fun setLoading(on: Boolean) { b.progress.isVisible = on }
    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()
    private fun alert(msg: String) {
        MaterialAlertDialogBuilder(this).setMessage(msg).setPositiveButton(android.R.string.ok, null).show()
    }

    companion object {
        private const val FAV = "\u0000favourites"
    }
}
