package com.iptvplayer.app

import android.app.PictureInPictureParams
import android.content.res.Configuration
import android.os.Bundle
import android.util.Rational
import android.view.View
import androidx.annotation.OptIn
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.core.view.isVisible
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.ui.PlayerView
import com.iptvplayer.app.databinding.ActivityPlayerBinding

@OptIn(UnstableApi::class)
class PlayerActivity : AppCompatActivity() {

    private lateinit var b: ActivityPlayerBinding
    private var player: ExoPlayer? = null
    private var http: DefaultHttpDataSource.Factory? = null
    private var index = 0
    private var triedAsHls = false
    private val queue get() = Session.queue

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        b = ActivityPlayerBinding.inflate(layoutInflater)
        setContentView(b.root)
        if (queue.isEmpty()) { finish(); return }
        index = (savedInstanceState?.getInt(EXTRA_INDEX) ?: intent.getIntExtra(EXTRA_INDEX, 0))
            .coerceIn(0, queue.lastIndex)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowInsetsControllerCompat(window, b.root).apply {
            hide(WindowInsetsCompat.Type.systemBars())
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }

        b.playerView.apply {
            setShowNextButton(false)
            setShowPreviousButton(false)
            setShowFastForwardButton(false)
            setShowRewindButton(false)
            setControllerVisibilityListener(PlayerView.ControllerVisibilityListener { v ->
                b.topBar.visibility = v
            })
        }
        val many = queue.size > 1
        b.prev.isVisible = many
        b.next.isVisible = many
        b.errorNext.isVisible = many
        b.back.setOnClickListener { finish() }
        b.prev.setOnClickListener { step(-1) }
        b.next.setOnClickListener { step(1) }
        b.errorNext.setOnClickListener { step(1) }
        b.retry.setOnClickListener { play() }
    }

    override fun onStart() {
        super.onStart()
        if (queue.isEmpty()) return
        initPlayer()
        play()
    }

    override fun onStop() {
        super.onStop()
        player?.release()
        player = null
        b.playerView.player = null
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putInt(EXTRA_INDEX, index)
    }

    // Leaving the app while watching shrinks the video into a small floating window.
    override fun onUserLeaveHint() {
        super.onUserLeaveHint()
        if (player?.isPlaying == true) {
            try {
                enterPictureInPictureMode(
                    PictureInPictureParams.Builder().setAspectRatio(Rational(16, 9)).build()
                )
            } catch (_: Exception) { }
        }
    }

    override fun onPictureInPictureModeChanged(isInPictureInPictureMode: Boolean, newConfig: Configuration) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig)
        b.playerView.useController = !isInPictureInPictureMode
        if (isInPictureInPictureMode) {
            b.topBar.visibility = View.GONE
            b.errorBox.visibility = View.GONE
        }
    }

    private fun initPlayer() {
        val httpFactory = DefaultHttpDataSource.Factory()
            .setAllowCrossProtocolRedirects(true)
            .setConnectTimeoutMs(15_000)
            .setReadTimeoutMs(20_000)
            .setUserAgent(DEFAULT_USER_AGENT)
        http = httpFactory
        val p = ExoPlayer.Builder(this)
            .setMediaSourceFactory(DefaultMediaSourceFactory(DefaultDataSource.Factory(this, httpFactory)))
            .build()
        p.addListener(object : Player.Listener {
            override fun onPlayerError(error: PlaybackException) = handleError(error)
            override fun onPlaybackStateChanged(state: Int) {
                if (state == Player.STATE_READY) b.errorBox.isVisible = false
            }
        })
        b.playerView.player = p
        player = p
    }

    private fun play(forceHls: Boolean = false) {
        val p = player ?: return
        val c = queue[index]
        triedAsHls = forceHls
        b.title.text = c.name
        b.subtitle.text = if (queue.size > 1) "${c.group}  ·  ${index + 1} / ${queue.size}" else c.group
        b.errorBox.isVisible = false

        // Some channels need a special "User-Agent" or "Referer" to let us in.
        http?.setUserAgent(c.userAgent ?: DEFAULT_USER_AGENT)
        http?.setDefaultRequestProperties(c.referrer?.let { mapOf("Referer" to it) } ?: emptyMap())

        val item = MediaItem.Builder()
            .setUri(c.url)
            .setMimeType(if (forceHls) MimeTypes.APPLICATION_M3U8 else guessMimeType(c.url))
            .setMediaMetadata(MediaMetadata.Builder().setTitle(c.name).build())
            .build()
        p.setMediaItem(item)
        p.prepare()
        p.playWhenReady = true
        b.playerView.showController()
    }

    private fun step(delta: Int) {
        if (queue.size < 2) return
        index = (index + delta + queue.size) % queue.size
        play()
    }

    private fun guessMimeType(url: String): String? {
        val u = url.lowercase()
        val path = u.substringBefore('?')
        return when {
            path.endsWith(".m3u8") || u.contains("m3u8") -> MimeTypes.APPLICATION_M3U8
            path.endsWith(".mpd") -> MimeTypes.APPLICATION_MPD
            else -> null // let the player work it out (.ts, .mp4, …)
        }
    }

    private fun handleError(error: PlaybackException) {
        val p = player ?: return
        when {
            // Live stream fell behind: jump back to "live".
            error.errorCode == PlaybackException.ERROR_CODE_BEHIND_LIVE_WINDOW -> {
                p.seekToDefaultPosition(); p.prepare(); return
            }
            // Link with no file ending that turned out to be HLS: try again as HLS.
            !triedAsHls && guessMimeType(queue[index].url) == null &&
                (error.errorCode == PlaybackException.ERROR_CODE_PARSING_CONTAINER_UNSUPPORTED ||
                    error.errorCode == PlaybackException.ERROR_CODE_PARSING_CONTAINER_MALFORMED) -> {
                play(forceHls = true); return
            }
        }
        val msg = when (error.errorCode) {
            PlaybackException.ERROR_CODE_IO_BAD_HTTP_STATUS -> getString(R.string.err_http)
            PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_FAILED,
            PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_TIMEOUT -> getString(R.string.err_network)
            PlaybackException.ERROR_CODE_DECODER_INIT_FAILED,
            PlaybackException.ERROR_CODE_DECODING_FORMAT_UNSUPPORTED,
            PlaybackException.ERROR_CODE_DECODING_FORMAT_EXCEEDS_CAPABILITIES -> getString(R.string.err_format)
            else -> getString(R.string.err_generic)
        }
        b.errorText.text = getString(R.string.err_with_code, msg, error.errorCodeName)
        b.errorBox.isVisible = true
    }

    companion object {
        const val EXTRA_INDEX = "index"
    }
}
