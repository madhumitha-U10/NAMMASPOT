import React, { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Activity, ArrowUpRight, CheckCircle2, Copy, Download, ExternalLink, Eye, Heart, MessageCircle, Package, Share2, ShoppingBag, Sparkles, Users } from "lucide-react";

function formatStatus(value) {
  return String(value || "new").toLowerCase() === "pending" ? "new" : String(value || "new").toLowerCase();
}

export default function SellerGrowthHub({ seller, products = [], enquiries = [], analytics = null, sellerLikes = 0, onNavigate }) {
  const totalViews = Number(analytics?.total_views || 0);
  const uniqueVisitors = Number(analytics?.unique_visitors || 0);
  const newEnquiries = enquiries.filter((item) => ["new", "pending"].includes(formatStatus(item.status))).length;
  const available = products.filter((item) => item.available !== false).length;
  const dailyRows = Array.isArray(analytics?.daily) ? analytics.daily : [];
  const days = Array.from({ length: 14 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (13 - index));
    const key = date.toISOString().slice(0, 10);
    const row = dailyRows.find((item) => String(item.date).slice(0, 10) === key);
    return { key, label: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), short: date.toLocaleDateString("en-IN", { weekday: "short" }), views: Number(row?.views || 0) };
  });
  const max = Math.max(1, ...days.map((day) => day.views));
  const points = days.map((day, index) => ({ ...day, x: 34 + index * (712 / 13), y: 142 - (day.views / max) * 108 }));
  const line = points.map((point) => point.x + "," + point.y).join(" ");
  const area = "34,142 " + line + " 746,142";
  const profileTasks = [
    Boolean(seller?.description?.trim()),
    Boolean(seller?.location?.trim() || seller?.city?.trim()),
    Boolean(seller?.phone?.trim()),
    Boolean(seller?.whatsapp_phone?.trim()),
    Boolean(seller?.profile_image_url),
    products.length >= 3
  ];
  const completion = Math.round((profileTasks.filter(Boolean).length / profileTasks.length) * 100);

  return (
    <section className="ns-growth-hub ns-overview-v2">
      <div className="ns-overview-welcome">
        <div><span className="eyebrow">SHOP OVERVIEW</span><h2>Your shop at a glance</h2><p>Track customer interest and manage the next important step.</p></div>
        <button type="button" className="ns-overview-view-shop" onClick={() => onNavigate("sharing")}><Share2 size={15}/> Share your shop</button>
      </div>

      <div className="ns-overview-metrics" aria-label="Business summary">
        <article><span><Eye size={15}/> Catalogue visits</span><strong>{totalViews.toLocaleString("en-IN")}</strong><small>Last 30 days</small></article>
        <article><span><Users size={15}/> Visitors</span><strong>{uniqueVisitors.toLocaleString("en-IN")}</strong><small>Estimated unique browsers</small></article>
        <article><span><MessageCircle size={15}/> New enquiries</span><strong>{newEnquiries.toLocaleString("en-IN")}</strong><small>Waiting for your reply</small></article>
        <article><span><Package size={15}/> Catalogue items</span><strong>{products.length.toLocaleString("en-IN")}</strong><small>{available} currently available</small></article>
      </div>

      <article className="ns-overview-chart-card">
        <div className="ns-overview-chart-heading">
          <div><span className="eyebrow">BUSINESS ANALYTICS</span><h3>Catalogue traffic</h3><p>Daily customer visits over the last 14 days</p></div>
          <div className="ns-overview-chart-total"><strong>{totalViews.toLocaleString("en-IN")}</strong><small>30-day visits</small></div>
        </div>
        <div className="ns-overview-chart" role="img" aria-label={"Daily catalogue visits: " + days.map((day) => day.label + " " + day.views).join(", ")}>
          <div className="ns-overview-y-labels"><span>{max.toLocaleString("en-IN")}</span><span>{Math.round(max * .66).toLocaleString("en-IN")}</span><span>{Math.round(max * .33).toLocaleString("en-IN")}</span><span>0</span></div>
          <svg viewBox="0 0 780 160" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="nsOverviewArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#842838" stopOpacity=".2"/><stop offset="100%" stopColor="#842838" stopOpacity="0"/></linearGradient></defs>
            {[26,64,103,142].map((y) => <line key={y} x1="34" y1={y} x2="746" y2={y} className="ns-overview-gridline"/>)}
            <polygon points={area} fill="url(#nsOverviewArea)"/>
            <polyline points={line} className="ns-overview-line"/>
            {points.map((point) => <circle key={point.key} cx={point.x} cy={point.y} r="3.5" className="ns-overview-point"><title>{point.label}: {point.views} visits</title></circle>)}
          </svg>
          <div className="ns-overview-x-labels">{points.filter((point, index) => index % 2 === 0).map((point) => <span key={point.key}>{point.label}</span>)}</div>
        </div>
        {analytics === null ? <p className="ns-overview-note">Analytics could not load. Refresh the dashboard to try again.</p> : totalViews === 0 ? <p className="ns-overview-note">No visits recorded yet. Share your catalogue to start seeing customer activity.</p> : <p className="ns-overview-note"><Activity size={13}/> Visits are counted after analytics became available. Older visits may not be included.</p>}
      </article>

      <div className="ns-overview-bottom">
        <article className="ns-overview-progress">
          <div><span className="eyebrow">SHOP PROFILE</span><strong>{completion}% complete</strong></div>
          <div className="ns-overview-progress-track" role="progressbar" aria-valuenow={completion} aria-valuemin="0" aria-valuemax="100"><span style={{ width: completion + "%" }}/></div>
          <p>{completion === 100 ? "Your shop profile has the key details customers need." : "Complete your profile so customers can learn about and contact your business."}</p>
          <button type="button" onClick={() => onNavigate("profile")}>Review shop profile <ArrowUpRight size={14}/></button>
        </article>
        <article className="ns-overview-actions">
          <span className="eyebrow">QUICK ACCESS</span>
          <button type="button" onClick={() => onNavigate("products")}><Package size={16}/><span><strong>Manage catalogue</strong><small>Add or update products</small></span><ArrowUpRight size={15}/></button>
          <button type="button" onClick={() => onNavigate("enquiries")}><MessageCircle size={16}/><span><strong>View enquiries</strong><small>{newEnquiries ? newEnquiries + " need your attention" : "No new enquiries"}</small></span><ArrowUpRight size={15}/></button>
          <button type="button" onClick={() => onNavigate("insights")}><Activity size={16}/><span><strong>Business insights</strong><small>Explore your shop performance</small></span><ArrowUpRight size={15}/></button>
        </article>
      </div>
    </section>
  );
}

export function SellerAnalyticsDashboard({ seller, analytics = null, products = [], enquiries = [], sellerLikes = 0 }) {
  const totalViews = Number(analytics?.total_views || 0);
  const uniqueVisitors = Number(analytics?.unique_visitors || 0);
  const todayViews = Number(analytics?.today_views || 0);
  const dailyRows = Array.isArray(analytics?.daily) ? analytics.daily : [];
  const sourceRows = Array.isArray(analytics?.sources) ? analytics.sources : [];
  const sourceLabels = { direct: "Direct link", whatsapp: "WhatsApp", instagram: "Instagram", qr: "QR code", search: "Search", other: "Other" };
  const days = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() - (13 - index));
    const key = date.toISOString().slice(0, 10);
    const row = dailyRows.find(item => String(item.date).slice(0, 10) === key);
    return { key, label: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), views: Number(row?.views || 0) };
  });
  const max = Math.max(1, ...days.map(day => day.views));
  const points = days.map((day, index) => ({ ...day, x: 38 + index * (704 / 13), y: 154 - (day.views / max) * 116 }));
  const line = points.map(point => point.x + "," + point.y).join(" ");
  const area = "38,154 " + line + " 742,154";
  const newEnquiries = enquiries.filter(item => ["new", "pending"].includes(formatStatus(item.status))).length;
  const available = products.filter(item => item.available !== false).length;
  return <section className="ns-analytics-page">
    <header className="ns-analytics-heading"><div><span className="eyebrow">BUSINESS PERFORMANCE</span><h2>Your business insights</h2><p>Understand how customers discover and explore your NammaSpot catalogue.</p></div><span className="ns-analytics-period">Last 30 days</span></header>
    <div className="ns-analytics-kpis">
      <article><span><Eye size={15}/> Page visits</span><strong>{totalViews.toLocaleString("en-IN")}</strong><small>{todayViews.toLocaleString("en-IN")} today</small></article>
      <article><span><Users size={15}/> Unique visitors</span><strong>{uniqueVisitors.toLocaleString("en-IN")}</strong><small>Estimated browsers</small></article>
      <article><span><MessageCircle size={15}/> New enquiries</span><strong>{newEnquiries.toLocaleString("en-IN")}</strong><small>Need your attention</small></article>
      <article><span><Heart size={15}/> Shop likes</span><strong>{Number(sellerLikes || 0).toLocaleString("en-IN")}</strong><small>People who liked your shop</small></article>
    </div>
    <article className="ns-analytics-chart-card">
      <div className="ns-analytics-chart-head"><div><span className="eyebrow">VISIBILITY TREND</span><h3>Catalogue visits</h3><p>Daily visits over the last 14 days</p></div><div className="ns-analytics-chart-total"><strong>{totalViews.toLocaleString("en-IN")}</strong><small>Total visits · 30 days</small></div></div>
      <div className="ns-analytics-chart" role="img" aria-label={"Daily catalogue visits: " + days.map(day => day.label + " " + day.views).join(", ")}>
        <div className="ns-analytics-y-labels"><span>{max}</span><span>{Math.round(max * .66)}</span><span>{Math.round(max * .33)}</span><span>0</span></div>
        <svg viewBox="0 0 780 180" preserveAspectRatio="none" aria-hidden="true">
          {[38,76,115,154].map(y => <line key={y} x1="38" y1={y} x2="742" y2={y} className="ns-analytics-gridline"/>)}
          <defs><linearGradient id="nsAnalyticsArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#8c2635" stopOpacity=".22"/><stop offset="100%" stopColor="#8c2635" stopOpacity="0"/></linearGradient></defs>
          <polygon points={area} fill="url(#nsAnalyticsArea)"/>
          <polyline points={line} className="ns-analytics-line"/>
          {points.map(point => <circle key={point.key} cx={point.x} cy={point.y} r="3.3" className="ns-analytics-point"><title>{point.label}: {point.views} visits</title></circle>)}
        </svg>
        <div className="ns-analytics-x-labels">{points.filter((point,index)=>index%2===0).map(point=><span key={point.key}>{point.label}</span>)}</div>
      </div>
      {analytics === null ? <p className="ns-growth-empty-note">Analytics could not load. Refresh the dashboard to try again.</p> : totalViews === 0 ? <p className="ns-growth-empty-note">No catalogue visits recorded yet. Share your shop link or QR code to start building visibility.</p> : <p className="ns-analytics-footnote"><Activity size={14}/> Visits are counted after the analytics feature became available. Older visits may not be included.</p>}
    </article>
    <div className="ns-analytics-bottom">
      <article className="ns-analytics-detail"><span className="eyebrow">DISCOVERY CHANNELS</span><h3>How customers found you</h3>{sourceRows.length ? <div className="ns-analytics-source-list">{sourceRows.map(item=><div key={item.source}><span>{sourceLabels[item.source] || "Other"}</span><strong>{Number(item.views || 0).toLocaleString("en-IN")}</strong></div>)}</div> : <p className="ns-growth-empty-note">Channel information will appear when visits include a tracked source such as WhatsApp, Instagram or QR.</p>}</article>
      <article className="ns-analytics-detail"><span className="eyebrow">CATALOGUE HEALTH</span><h3>Keep your shop ready</h3><div className="ns-analytics-health-row"><span>Catalogue products</span><strong>{products.length}</strong></div><div className="ns-analytics-health-row"><span>Available products</span><strong>{available}</strong></div><div className="ns-analytics-health-row"><span>New enquiries</span><strong>{newEnquiries}</strong></div><p className="ns-growth-empty-note">Keep photos, prices and availability up to date for a better customer experience.</p></article>
    </div>
  </section>;
}

export function SellerGrowthSharing({ seller }) {
  const [notice, setNotice] = useState("");
  const publicUrl = typeof window !== "undefined" && seller?.slug ? window.location.origin + "/s/" + seller.slug : "";
  const qrUrl = publicUrl ? publicUrl + "?source=qr" : "";
  const whatsappShareUrl = publicUrl ? publicUrl + "?source=whatsapp" : "";
  const instagramUrl = publicUrl ? publicUrl + "?source=instagram" : "";
  const businessName = seller?.business_name || seller?.name || "My business";
  const shareText = "Discover " + businessName + " on NammaSpot. Browse the catalogue here: " + whatsappShareUrl;
  const totalViews = Number(analytics?.total_views || 0);
  const uniqueVisitors = Number(analytics?.unique_visitors || 0);
  const todayViews = Number(analytics?.today_views || 0);
  const dailyRows = Array.isArray(analytics?.daily) ? analytics.daily : [];
  const dailyMax = Math.max(1, ...dailyRows.map(item => Number(item.views || 0)));
  const recentDays = Array.from({length:7},(_,index)=>{
    const date=new Date();
    date.setDate(date.getDate()-(6-index));
    const key=date.toISOString().slice(0,10);
    const row=dailyRows.find(item=>String(item.date).slice(0,10)===key);
    return {key,label:date.toLocaleDateString("en-IN",{weekday:"short"}),views:Number(row?.views||0)};
  });
  const sourceLabels={direct:"Direct link",whatsapp:"WhatsApp",instagram:"Instagram",qr:"QR code",search:"Search",other:"Other"};
  const sourceRows=Array.isArray(analytics?.sources)?analytics.sources:[];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setNotice("Catalogue link copied.");
    } catch {
      setNotice("Select and copy the catalogue link shown below.");
    }
  };

  const share = () => {
    if (navigator.share) {
      navigator.share({ title: businessName + " on NammaSpot", text: shareText, url: whatsappShareUrl }).catch(() => {});
    } else {
      window.open("https://wa.me/?text=" + encodeURIComponent(shareText), "_blank", "noopener,noreferrer");
    }
  };

  const copyInstagramLink = async () => {
    try {
      await navigator.clipboard.writeText(instagramUrl);
      setNotice("Instagram bio link copied. Paste it into your Instagram profile.");
    } catch {
      setNotice("Copy is unavailable. Select and copy the Instagram link below: " + instagramUrl);
    }
  };

  const downloadQr = () => {
    const svg = document.querySelector("#nammaspot-growth-qr svg");
    if (!svg) { setNotice("QR code is loading. Try again in a moment."); return; }
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = "nammaspot-" + String(seller?.slug || "catalogue") + "-qr.svg";
    link.click();
    URL.revokeObjectURL(objectUrl);
    setNotice("QR code downloaded.");
  };

  return (
    <section className="ns-growth-share">
      <div className="ns-growth-share-intro"><span className="eyebrow">GET DISCOVERED</span><h2>Take your catalogue everywhere.</h2><p>Share your NammaSpot link online or display this QR code at your shop, stall, packaging or business card.</p></div>
      <div className="ns-growth-share-card">
        <div className="ns-growth-qr" id="nammaspot-growth-qr"><QRCodeSVG value={qrUrl || "https://nammaspot.vercel.app"} size={190} level="H" includeMargin/></div>
        <div className="ns-growth-share-copy"><span className="eyebrow">YOUR PUBLIC CATALOGUE</span><h3>{businessName}</h3><p>Customers can scan this code to open your NammaSpot catalogue.</p><code>{publicUrl}</code><div className="button-row"><button type="button" className="primary-button" onClick={downloadQr}><Download size={16}/> Download QR</button><button type="button" className="secondary-button" onClick={copyLink}><Copy size={16}/> Copy link</button><button type="button" className="secondary-button" onClick={copyInstagramLink}><Copy size={16}/> Instagram bio link</button></div><button type="button" className="ns-growth-whatsapp" onClick={share}><Share2 size={16}/> Share catalogue</button>{notice && <p className="ns-growth-share-notice" role="status">{notice}</p>}</div>
      </div>
      <div className="ns-growth-share-tips"><h3>Where can you use your QR?</h3><div><span>01</span><p>Display it near your shop counter or stall.</p></div><div><span>02</span><p>Add it to packaging, thank-you cards or printed flyers.</p></div><div><span>03</span><p>Share your catalogue link in WhatsApp and Instagram.</p></div></div>
    </section>
  );
}
