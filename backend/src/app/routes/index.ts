import { RequestHandler, Router } from "express";

import { generalSettingsRouter } from "../modules/general-settings/general-settings.routes";
import { homeBannerRouter } from "../modules/homeBanner/homeBanner.route";
import { aboutUsRouter } from "../modules/aboutUs/about.route";
import { counterRouter } from "../modules/counter/counter.route";
import { faqRouter } from "../modules/faq/faq.route";
import { privacyPolicyRouter } from "../modules/privacypolicy/privacypolicy.route";
import { termsRouter } from "../modules/terms/terms.route";
import { contactRouter } from "../modules/contacts/contacts.route";
import { productsRouter } from "../modules/products/product.router";
import { seoPagesRouter } from "../modules/seo-pages/seoPages.route";
import { categoriesRouter } from "../modules/categories/categories.route";
import { whyChooseUsRouter } from "../modules/whyUs/whyUs.route";
import { howToOrderRouter } from "../modules/howToOrder/howToOrders.route";
import { enquiryRouter } from "../modules/enquiryForm/enquiryForm.route";
import { adminAuthRouter } from "../modules/admin/adminRoute";
import { aiTrasformationRouter } from "../modules/ai-trasformation/aiTrasformation.route";
import { aiToolsRouter } from "../modules/ai-tools/aiTools.route";
import { techStackRouter } from "../modules/techStack/techStack.route";
import { introVideoRouter } from "../modules/introVideo/introVideo.route";
import { portfolioRouter } from "../modules/ourPortfolio/ourPotfolio.route";
import { ourClientsRouter } from "../modules/ourClients/ourClients.route";
import { blogsRouter } from "../modules/blog/blog.route";
import { workProcessRouter } from "../modules/workProcess/workProcess.route";
import { careerRouter } from "../modules/career/career.route";
import { careerApplicationRouter } from "../modules/careerForm/careerForm.route";
import { careerBenefitsRouter } from "../modules/careerBenifits/careerBenifits.route";
import { workCultureRouter } from "../modules/workClucture/workClucture.route";
import { leadershipRouter } from "../modules/leadership/leadership.route";
import { ourTeamRouter } from "../modules/ourTeam/ourTeam.route";
import { awardsRouter } from "../modules/awards/awards.route";
import { testimonialsRouter } from "../modules/testimonials/testimonials.route";
import { servicesRouter } from "../modules/services/services.router";
import { industriesRouter } from "../modules/industries/industries.router";
import { roleRouter } from "../modules/role/role.route";
import { authorize, protect } from "../modules/role/role.controller";

const router = Router();

// key = sidebar menu ki key. Jiski key nahi, us par ye guard nahi lagta
const moduleRoutes: { path: string; route: Router; key?: string }[] = [
  { path: "/auth", route: adminAuthRouter },
  { path: "/admin-auth", route: adminAuthRouter },
  { path: "/role", route: roleRouter },

  { path: "/home-banner", route: homeBannerRouter, key: "homeBanner" },
  {
    path: "/ai-trasformation",
    route: aiTrasformationRouter,
    key: "ai-trasformation",
  },
  { path: "/ai-tools", route: aiToolsRouter, key: "ai-tools" },
  { path: "/tech-stack", route: techStackRouter, key: "tech-stack" },
  { path: "/intro-video", route: introVideoRouter, key: "intro-video" },
  { path: "/portfolio", route: portfolioRouter, key: "portfolio" },
  { path: "/our-clients", route: ourClientsRouter, key: "clients" },
  { path: "/counter", route: counterRouter, key: "counter" },
  { path: "/blogs", route: blogsRouter, key: "insights" },
  { path: "/categories", route: categoriesRouter, key: "products" },
  { path: "/products", route: productsRouter, key: "products" },
  { path: "/why-choose-us", route: whyChooseUsRouter, key: "why-choose-us" },
  { path: "/work-process", route: workProcessRouter, key: "work-process" },
  { path: "/about-us", route: aboutUsRouter, key: "aboutUs" },
  {
    path: "/enquiries-contacts",
    route: contactRouter,
    key: "contact-enquires",
  },
  { path: "/enquiries", route: enquiryRouter, key: "contact-enquires" },
  { path: "/career", route: careerRouter, key: "career" },
  { path: "/career-form", route: careerApplicationRouter, key: "job-enquires" },
  {
    path: "/career-benifits",
    route: careerBenefitsRouter,
    key: "career-benifits",
  },
  { path: "/work-culture", route: workCultureRouter, key: "work-clucture" },
  { path: "/ledership", route: leadershipRouter, key: "leadership" },
  { path: "/our-team", route: ourTeamRouter, key: "our-team" },
  { path: "/awards", route: awardsRouter, key: "awards" },
  { path: "/testimonials", route: testimonialsRouter, key: "testimonials" },
  { path: "/faq", route: faqRouter, key: "faq" },
  {
    path: "/privacy-policy",
    route: privacyPolicyRouter,
    key: "privacy-policy",
  },
  {
    path: "/terms-and-conditions",
    route: termsRouter,
    key: "terms-and-conditions",
  },
  { path: "/how-to-order", route: howToOrderRouter, key: "settings" },
  { path: "/services", route: servicesRouter, key: "services-list" },
  { path: "/industries", route: industriesRouter, key: "industry-list" },
  { path: "/seo-pages", route: seoPagesRouter, key: "seo-pages" },
  { path: "/settings", route: generalSettingsRouter, key: "settings" },
];

// in forms ko public website se koi bhi bhej sakta hai, par padh nahi sakta
const PUBLIC_FORMS = ["/enquiries-contacts", "/enquiries", "/career-form"];

const guard =
  (path: string, key: string): RequestHandler =>
  (req, res, next) => {
    const isForm = PUBLIC_FORMS.includes(path);
    const isRead = req.method === "GET" || req.method === "HEAD";

    // website ka content sab padh sakte hain
    if (isRead && !isForm) return next();
    // public form submit
    if (req.method === "POST" && isForm && req.path === "/") return next();

    const action =
      req.method === "POST"
        ? "add"
        : req.method === "DELETE"
          ? "delete"
          : "edit";
    const permission = isRead ? key : `${key}:${action}`;

    protect(req, res, () => authorize(permission)(req, res, next));
  };

moduleRoutes.forEach(({ path, route, key }) => {
  if (key) router.use(path, guard(path, key), route);
  else router.use(path, route);
});

export default router;
