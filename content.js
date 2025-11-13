(async function(){
  function q(s,r=document){return r.querySelector(s)}
  function money(n){return"$"+Number(n).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}
  try{
    let appid=null
    let tagElem=document.querySelector('.glance_tags[data-appid]')
    if(tagElem) appid=tagElem.getAttribute('data-appid')
    if(!appid){
      let m=location.pathname.match(/\/app\/(\d+)/)
      if(m) appid=m[1]
    }
    console.log("found appid",appid)
    if(!appid) return
    let priceUsd=null
    try{
      let r=await fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&cc=us&l=en&filters=price_overview`)
      let json=await r.json()
      let data=json[appid] && json[appid].data && json[appid].data.price_overview
      if(data && (data.initial!=null)){
        priceUsd=data.initial/100
        console.log("price from Steam API (initial cents)",data.initial,"priceUsd",priceUsd)
      }
    }catch(e){console.error(e)}
    let reviewsCount=null
    try{
      let r2=await fetch(`https://store.steampowered.com/appreviews/${appid}?json=1&language=all&purchase_type=all&filter=summary`)
      let j2=await r2.json()
      if(j2 && j2.query_summary){
        if(j2.query_summary.num_reviews!=null) reviewsCount=j2.query_summary.num_reviews
        if(j2.query_summary.num_total!=null) reviewsCount=j2.query_summary.num_total
        if(j2.query_summary.total_reviews!=null) reviewsCount=j2.query_summary.total_reviews
      }
    }catch(e){console.error(e)}
    if(!reviewsCount){
      let meta=q('#userReviews meta[itemprop="reviewCount"]')
      if(meta) reviewsCount=parseInt(meta.getAttribute('content'),10)
    }
    console.log("reviewsCount",reviewsCount)
    if(priceUsd==null){
      let priceText=null
      let priceElem=q('.game_purchase_price')
      if(priceElem) priceText=priceElem.innerText
      if(!priceText){
        let m=location.pathname.match(/\/app\/\d+\/.*?(\$[\d.,]+)/)
        if(m) priceText=m[1]
      }
      if(priceText){
        let cleaned=priceText.replace(/[^0-9.,]/g,'').replace(',','.')
        priceUsd=parseFloat(cleaned)
        console.log("price parsed from page text",priceUsd)
      }
    }
    if(priceUsd==null) priceUsd=0
    let calcUrl=`https://steam-revenue-calculator.com/?reviews=${encodeURIComponent(reviewsCount||0)}&price=${encodeURIComponent(priceUsd)}`
    let res = await new Promise(resolv=>chrome.runtime.sendMessage({type:"fetchCalc",url:calcUrl,base:location.origin},r=>resolv(r)))
    console.log("background intelligence result",res)
    let box = res && res.pickBox ? Number(res.pickBox) : 36
    let pctList = res && res.pickPercents ? res.pickPercents.map(Number) : [0.09,0.2,0.12,0.177,0.118]
    console.log("using boxleiter",box,"using percent list",pctList)
    let reviews = Number(reviewsCount)||0
    let price = Number(priceUsd)||0
    let estimatedSales = reviews * box
    let gross = estimatedSales * price
    let adjRegional = gross * (pctList[0]||0.09)
    let discounts = gross * (pctList[1]||0.2)
    let refunds = gross * (pctList[2]||0.12)
    let steamCut = gross * (pctList[3]||0.177)
    let vat = gross * (pctList[4]||0.118)
    let net = gross - (adjRegional+discounts+refunds+steamCut+vat)
    console.log("CALCULATION DETAILS",{reviews,box,estimatedSales,price,gross,adjRegional,discounts,refunds,steamCut,vat,net})
    if(net>gross){
      console.warn("net>gross — clipping")
      net = gross*0.95
    }
    let container=q('#glanceMidCtn')
    if(container){
      let existing=q('#steamRevenueInjected')
      if(existing) existing.remove()
      let el=document.createElement('div')
      el.id='steamRevenueInjected'
      el.style.marginTop='8px'
      el.innerHTML=`
        <a class="user_reviews_summary_row" href="#app_reviews_hash">
          <div class="subtitle column all" style="color:#798a95">Gross Revenue:</div>
          <div class="summary column" style="color:#798a95">
            <span class="game_review_summary positive" style="color:#798a95">${money(gross)}</span>
          </div>
        </a>
        <a class="user_reviews_summary_row" href="#app_reviews_hash">
          <div class="subtitle column all" style="color:#798a95">Net Revenue:</div>
          <div class="summary column" style="color:#798a95">
            <span class="game_review_summary positive" style="color:#66C0F4">${money(net)}</span>
          </div>
        </a>
      `
      let reviewsNode=q('#userReviews')
      if(reviewsNode && reviewsNode.parentNode){
        reviewsNode.parentNode.insertBefore(el,reviewsNode.nextSibling)
      } else {
        container.appendChild(el)
      }
    }
    console.log("FINAL_VALUES",{appid:appid,priceUsd:price,reviewsCount:reviews,gross:gross,net:net,box:box,pctList:pctList})
  }catch(e){
    console.error("extension main error",e)
  }
})()
