class NoticeFeatures:
  def __init__(
    self,
    exchange,
    symbol=None,
    markets=None,
    networks=None,
    cex_mentions=None,
    dex_mentions=None,
    source_url=None,
    min_sell_ref_price=None,
    dex_candidates=None,
    keywords=None,
    tge_signals=None,
    notes=None,
  ):
    self.exchange=exchange
    self.symbol=symbol
    self.markets=markets or []
    self.networks=networks or []
    self.cex_mentions=cex_mentions or []
    self.dex_mentions=dex_mentions or []
    self.source_url=source_url
    self.min_sell_ref_price=min_sell_ref_price
    self.dex_candidates=dex_candidates or []
    self.keywords=keywords or []
    self.tge_signals=tge_signals or []
    self.notes=notes or []
