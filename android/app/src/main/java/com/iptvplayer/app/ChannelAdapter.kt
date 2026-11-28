package com.iptvplayer.app

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.core.view.isVisible
import androidx.recyclerview.widget.RecyclerView
import coil.dispose
import coil.load
import com.iptvplayer.app.databinding.ItemChannelBinding

class ChannelAdapter(
    private val favorites: Set<String>,
    private val onClick: (Channel) -> Unit,
    private val onLongClick: (Channel) -> Unit,
    private val onFavorite: (Channel) -> Unit,
) : RecyclerView.Adapter<ChannelAdapter.VH>() {

    private var items: List<Channel> = emptyList()

    fun submit(list: List<Channel>) {
        items = list
        notifyDataSetChanged()
    }

    class VH(val b: ItemChannelBinding) : RecyclerView.ViewHolder(b.root)

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int) =
        VH(ItemChannelBinding.inflate(LayoutInflater.from(parent.context), parent, false))

    override fun getItemCount() = items.size

    override fun onBindViewHolder(h: VH, position: Int) {
        val c = items[position]
        h.b.name.text = c.name
        h.b.group.text = c.group
        h.b.initial.text = c.name.firstOrNull()?.uppercase() ?: "?"

        h.b.logo.dispose()
        h.b.logo.setImageDrawable(null)
        h.b.logo.isVisible = c.logo.isNotEmpty()
        if (c.logo.isNotEmpty()) {
            h.b.logo.load(c.logo) {
                crossfade(true)
                listener(onError = { _, _ -> h.b.logo.isVisible = false })
            }
        }

        h.b.fav.setImageResource(if (c.url in favorites) R.drawable.ic_star else R.drawable.ic_star_border)
        h.b.root.setOnClickListener { onClick(c) }
        h.b.root.setOnLongClickListener { onLongClick(c); true }
        h.b.fav.setOnClickListener {
            onFavorite(c)
            val pos = h.bindingAdapterPosition
            if (pos != RecyclerView.NO_POSITION && pos < items.size) notifyItemChanged(pos)
        }
    }
}
