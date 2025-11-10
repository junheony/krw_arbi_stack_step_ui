import httpx,re
from collections import defaultdict
from .features import NoticeFeatures

DEX_KEYWORDS={
  'alpha': {'name':'Binance Alpha','url':'https://www.binance.com/en/launchpool','network':'ETH'},
  'jupiter': {'name':'Jupiter','url':'https://jup.ag/','network':'SOL'},
  'raydium': {'name':'Raydium','url':'https://raydium.io/','network':'SOL'},
  'camelot': {'name':'Camelot','url':'https://camelot.exchange/','network':'ARB'},
  'uniswap': {'name':'Uniswap','url':'https://app.uniswap.org/','network':'ETH'},
  'sushiswap': {'name':'SushiSwap','url':'https://www.sushi.com/','network':'ETH'},
  'pancake': {'name':'PancakeSwap','url':'https://pancakeswap.finance/','network':'BSC'},
}

NETWORK_KEYWORDS={
  'solana':'SOL',
  'sol':'SOL',
  'ethereum':'ETH',
  'erc20':'ETH',
  'arbitrum':'ARB',
  'base':'BASE',
  'bsc':'BSC',
  'bnb':'BSC',
  'polygon':'MATIC',
  'matic':'MATIC',
}

TGE_KEYWORDS=['tge','launchpad','launchpool','token generation event','ido','ieo','claim','airdrop','vesting']

def _extract_keywords(text:str):
  kw=defaultdict(list)
  lower=text.lower()
  for word,nid in NETWORK_KEYWORDS.items():
    if word in lower: kw['networks'].append(nid)
  for dex,meta in DEX_KEYWORDS.items():
    if dex in lower: kw['dex'].append(meta)
  for tk in TGE_KEYWORDS:
    if tk in lower: kw['tge'].append(tk)
  return kw

async def fetch_and_parse(url:str)->NoticeFeatures:
  async with httpx.AsyncClient(timeout=5.0) as c:
    r=await c.get(url); r.raise_for_status(); text=r.text
    markets=['KRW'] if 'KRW' in text else []
    symbol=None
    m=re.search(r"\(([A-Z0-9]{2,12})\)", text)
    if m: symbol=m.group(1)
    kw=_extract_keywords(text)
    dex_mentions=[d['name'] for d in kw.get('dex',[])]
    networks=list(dict.fromkeys(kw.get('networks',[])))
    tge=list(dict.fromkeys(kw.get('tge',[])))
    notes=[]
    if 'solana' in text.lower() or 'sol' in text.lower():
      notes.append('솔라나 언급 감지')
    if tge:
      notes.append('TGE 관련 키워드 감지')
    return NoticeFeatures(
      'UPBIT',
      symbol=symbol,
      markets=markets,
      networks=networks,
      dex_mentions=dex_mentions,
      dex_candidates=kw.get('dex',[]),
      source_url=url,
      keywords=networks+ [d['name'] for d in kw.get('dex',[])] + tge,
      tge_signals=tge,
      notes=notes,
    )
