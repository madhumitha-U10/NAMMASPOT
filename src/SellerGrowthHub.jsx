import React, { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Activity, ArrowUpRight, CheckCircle2, Copy, Download, ExternalLink, Eye, Heart, MessageCircle, Package, Share2, ShoppingBag, Sparkles, Users } from "lucide-react";

function formatStatus(value) {
  return String(value || "new").toLowerCase() === "pending" ? "new" : String(value || "new").toLowerCase();
}

export default function SellerGrowthHub({ seller, products = [], enquiries = [], analytics = null, sellerLikes = 0, onNavigate }) {
  const [notice, setNotice] = useState("");
  const publicUrl = typeof window !== "undefined" && seller?.slug
    ? window.location.origin + "/s/" + seller.slug
    : "";


  const metrics = useMemo(() => {
    const newEnquiries = enquiries.filter((item) => ["new", "pending"].includes(formatStatus(item.status))).length;
    const replied = enquiries.filter((item) => ["replied", "responded"].includes(formatStatus(item.status))).length;
    const available = products.filter((item) => item.available !== false).length;
    return { newEnquiries, replied, available };
  }, [products, enquiries]);

  const profileTasks = [
    ["Business description", Boolean(seller?.description?.trim())],
    ["Business location", Boolean(seller?.location?.trim() || seller?.city?.trim())],
    ["Contact number", Boolean(seller?.phone?.trim())],
    ["WhatsApp number", Boolean(seller?.whatsapp_phone?.trim())],
    ["Business photo or logo", Boolean(seller?.profile_image_url)],
    ["At least 3 catalogue items", products.length >= 3],
  ];
  const completed = profileTasks.filter(([, done]) => done).length;
  const completion = Math.round((completed / profileTasks.length) * 100);
  const totalViews = Number(analytics?.total_views || 0);
  const uniqueVisitors = Number(analytics?.unique_visitors || 0);
  const todayViews = Number(analytics?.today_views || 0);
  const dailyRows = Array.isArray(analytics?.daily) ? analytics.daily : [];
  const dailyMax = Math.max(1, ...dailyRows.map((item) => Number(item.views || 0)));
  const recentDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    const row = dailyRows.find((item) => String(item.date).slice(0, 10) === key);
    return { key, label: date.toLocaleDateString("en-IN", { weekday: "short" }), views: Number(row?.views || 0) };
  });
  const chartPoints = recentDays.map((day, index) => ({
    ...day,
    x: 24 + index * (652 / 6),
    y: 140 - (day.views / dailyMax) * 112
  }));
  const chartLine = chartPoints.map((point) => point.x + "," + point.y).join(" ");
  const chartArea = "24,140 " + chartLine + " 676,140";
  const sourceLabels = { direct: "Direct link", whatsapp: "WhatsApp", instagram: "Instagram", qr: "QR code", search: "Search", other: "Other" };
  const sourceRows = Array.isArray(analytics?.sources) ? analytics.sources : [];

  const copyLink = async () => {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setNotice("Your catalogue link has been copied.");
    } catch {
      setNotice("Copy is unavailable in this browser. Select and copy the catalogue link below.");
    }
  };

  const shareWhatsApp = () => {
    if (!publicUrl) return;
    const message = "Explore " + (seller?.business_name || seller?.name || "my business") + " on NammaSpot: " + publicUrl;
    window.open("https://wa.me/?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  };

  const downloadQr = () => {
    const svg = document.querySelector("#nammaspot-seller-qr svg");
    if (!svg) {
      setNotice("QR code is still loading. Please try again.");
      return;
    }
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "nammaspot-catalogue-qr.svg";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setNotice("QR code downloaded. You can print it or add it to your shop display.");
  };

  return (
    <section className="ns-growth-hub">
      {notice && <div className="ns-growth-notice" role="status">{notice}<button type="button" onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div>}
      <div className="ns-growth-welcome">
        <div>
          <span className="eyebrow">YOUR BUSINESS AT A GLANCE</span>
          <h2>Welcome, {seller?.owner_name || seller?.business_name || "seller"}.</h2>
          <p>Here are a few simple ways to keep your NammaSpot catalogue useful and easy to discover.</p>
        </div>
        <span className="ns-growth-welcome-icon"><Sparkles size={23}/></span>
      </div>

      <div className="ns-growth-metrics" aria-label="Seller activity summary">
        <article className="ns-growth-metric"><span><Heart size={17}/> Shop likes</span><strong>{Number(sellerLikes || 0).toLocaleString("en-IN")}</strong><small>People who appreciate your shop</small></article>
        <article className="ns-growth-metric"><span><Eye size={17}/> Page visits · 30 days</span><strong>{totalViews}</strong><small>{todayViews} today</small></article>
        <article className="ns-growth-metric"><span><Users size={17}/> Visitors · 30 days</span><strong>{uniqueVisitors}</strong><small>Estimated unique browsers</small></article>
        <article className="ns-growth-metric"><span><Package size={17}/> Catalogue items</span><strong>{products.length}</strong><small>{metrics.available} currently available</small></article>
        <article className="ns-growth-metric"><span><MessageCircle size={17}/> Enquiries</span><strong>{enquiries.length}</strong><small>{metrics.newEnquiries} need your attention</small></article>
        <article className="ns-growth-metric"><span><CheckCircle2 size={17}/> Replied</span><strong>{metrics.replied}</strong><small>Marked as replied</small></article>
      </div>
      <p className="ns-growth-data-note"><Activity size={14}/> Visits start counting after this update. A browser is counted once per seller every 30 minutes; older visits are not available.</p>
      <article className="ns-growth-panel ns-growth-analytics">
        <div className="ns-growth-panel-head"><div><span className="eyebrow">CUSTOMER ACTIVITY</span><h3>People visiting your page</h3></div><span className="ns-growth-range">Last 7 days</span></div>
        <div className="ns-growth-line-chart" role="img" aria-label={"Seller page visits over the last seven days: " + recentDays.map((day) => day.label + " " + day.views).join(", ")}>
          <svg viewBox="0 0 700 166" preserveAspectRatio="none" aria-hidden="true">
            {[28, 65, 102, 140].map((y) => <line key={y} x1="24" y1={y} x2="676" y2={y} className="ns-growth-chart-gridline"/>)}
            <polygon points={chartArea} className="ns-growth-chart-area"/>
            <polyline points={chartLine} className="ns-growth-chart-line"/>
            {chartPoints.map((point) => <circle key={point.key} cx={point.x} cy={point.y} r="4.5" className="ns-growth-chart-point"><title>{point.label}: {point.views} visits</title></circle>)}
          </svg>
          <div className="ns-growth-chart-labels">{recentDays.map((day) => <span key={day.key}><strong>{day.views}</strong><small>{day.label}</small></span>)}</div>
        </div>
        {analytics === null ? <p className="ns-growth-empty-note">Customer analytics could not load just now. Refresh the dashboard to try again.</p> : !totalViews ? <p className="ns-growth-empty-note">No visits recorded yet. Share your catalogue link or QR code to start seeing customer activity.</p> : null}
        {sourceRows.length > 0 && <div className="ns-growth-sources"><strong>How customers found you</strong>{sourceRows.map((item) => <span key={item.source}>{sourceLabels[item.source] || "Other"} <b>{Number(item.views || 0)}</b></span>)}</div>}
      </article>

      <div className="ns-growth-columns">
        <article className="ns-growth-panel">
          <div className="ns-growth-panel-head"><div><span className="eyebrow">PROFILE CHECKLIST</span><h3>Make your profile customer-ready</h3></div><strong className="ns-growth-percent">{completion}%</strong></div>
          <div className="ns-growth-progress" role="progressbar" aria-valuenow={completion} aria-valuemin="0" aria-valuemax="100"><span style={{ width: completion + "%" }}/></div>
          <ul className="ns-growth-checklist">
            {profileTasks.map(([label, done]) => <li key={label} className={done ? "done" : ""}><CheckCircle2 size={17}/><span>{label}</span>{!done && <button type="button" onClick={() => onNavigate("profile")}>Add</button>}</li>)}
          </ul>
        </article>

        <article className="ns-growth-panel ns-growth-actions-panel">
          <span className="eyebrow">QUICK ACTIONS</span>
          <h3>Keep your business moving</h3>
          <button type="button" className="ns-growth-action" onClick={() => onNavigate("products")}><span><Package size={18}/><span><strong>Update your catalogue</strong><small>Add products, prices and availability</small></span></span><ArrowUpRight size={17}/></button>
          <button type="button" className="ns-growth-action" onClick={() => onNavigate("enquiries")}><span><MessageCircle size={18}/><span><strong>Check customer enquiries</strong><small>{metrics.newEnquiries ? metrics.newEnquiries + " new or pending" : "No new enquiries right now"}</small></span></span><ArrowUpRight size={17}/></button>
          <button type="button" className="ns-growth-action" onClick={() => onNavigate("sharing")}><span><Share2 size={18}/><span><strong>Share your catalogue</strong><small>Copy your link or download a QR code</small></span></span><ArrowUpRight size={17}/></button>
          <button type="button" className="ns-growth-action" onClick={() => onNavigate("profile")}><span><Sparkles size={18}/><span><strong>Improve your shop profile</strong><small>Add photos, location and business details</small></span></span><ArrowUpRight size={17}/></button>
        </article>
      </div>

      <article className="ns-growth-tip">
        <span className="ns-growth-tip-icon"><Sparkles size={19}/></span>
        <div><strong>A small tip for more enquiries</strong><p>Keep product photos clear, prices up to date and availability accurate. Share your catalogue link in your WhatsApp status and Instagram bio.</p></div>
      </article>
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
