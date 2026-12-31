"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const general_settings_routes_1 = require("../modules/general-settings/general-settings.routes");
const homeBanner_route_1 = require("../modules/homeBanner/homeBanner.route");
const about_route_1 = require("../modules/aboutUs/about.route");
const counter_route_1 = require("../modules/counter/counter.route");
const faq_route_1 = require("../modules/faq/faq.route");
const privacypolicy_route_1 = require("../modules/privacypolicy/privacypolicy.route");
const terms_route_1 = require("../modules/terms/terms.route");
const contacts_route_1 = require("../modules/contacts/contacts.route");
const product_router_1 = require("../modules/products/product.router");
const seoPages_route_1 = require("../modules/seo-pages/seoPages.route");
const categories_route_1 = require("../modules/categories/categories.route");
const whyUs_route_1 = require("../modules/whyUs/whyUs.route");
const howToOrders_route_1 = require("../modules/howToOrder/howToOrders.route");
const enquiryForm_route_1 = require("../modules/enquiryForm/enquiryForm.route");
const adminRoute_1 = require("../modules/admin/adminRoute");
const aiTrasformation_route_1 = require("../modules/ai-trasformation/aiTrasformation.route");
const aiTools_route_1 = require("../modules/ai-tools/aiTools.route");
const techStack_route_1 = require("../modules/techStack/techStack.route");
const introVideo_route_1 = require("../modules/introVideo/introVideo.route");
const ourPotfolio_route_1 = require("../modules/ourPortfolio/ourPotfolio.route");
const ourClients_route_1 = require("../modules/ourClients/ourClients.route");
const blog_route_1 = require("../modules/blog/blog.route");
const workProcess_route_1 = require("../modules/workProcess/workProcess.route");
const career_route_1 = require("../modules/career/career.route");
const careerForm_route_1 = require("../modules/careerForm/careerForm.route");
const careerBenifits_route_1 = require("../modules/careerBenifits/careerBenifits.route");
const workClucture_route_1 = require("../modules/workClucture/workClucture.route");
const leadership_route_1 = require("../modules/leadership/leadership.route");
const ourTeam_route_1 = require("../modules/ourTeam/ourTeam.route");
const awards_route_1 = require("../modules/awards/awards.route");
const testimonials_route_1 = require("../modules/testimonials/testimonials.route");
const services_router_1 = require("../modules/services/services.router");
const industries_router_1 = require("../modules/industries/industries.router");
const role_route_1 = require("../modules/role/role.route");
const role_controller_1 = require("../modules/role/role.controller");
const router = (0, express_1.Router)();
// key = sidebar menu ki key. Jiski key nahi, us par ye guard nahi lagta
const moduleRoutes = [
    { path: "/auth", route: adminRoute_1.adminAuthRouter },
    { path: "/admin-auth", route: adminRoute_1.adminAuthRouter },
    { path: "/role", route: role_route_1.roleRouter },
    { path: "/home-banner", route: homeBanner_route_1.homeBannerRouter, key: "homeBanner" },
    {
        path: "/ai-trasformation",
        route: aiTrasformation_route_1.aiTrasformationRouter,
        key: "ai-trasformation",
    },
    { path: "/ai-tools", route: aiTools_route_1.aiToolsRouter, key: "ai-tools" },
    { path: "/tech-stack", route: techStack_route_1.techStackRouter, key: "tech-stack" },
    { path: "/intro-video", route: introVideo_route_1.introVideoRouter, key: "intro-video" },
    { path: "/portfolio", route: ourPotfolio_route_1.portfolioRouter, key: "portfolio" },
    { path: "/our-clients", route: ourClients_route_1.ourClientsRouter, key: "clients" },
    { path: "/counter", route: counter_route_1.counterRouter, key: "counter" },
    { path: "/blogs", route: blog_route_1.blogsRouter, key: "insights" },
    { path: "/categories", route: categories_route_1.categoriesRouter, key: "products" },
    { path: "/products", route: product_router_1.productsRouter, key: "products" },
    { path: "/why-choose-us", route: whyUs_route_1.whyChooseUsRouter, key: "why-choose-us" },
    { path: "/work-process", route: workProcess_route_1.workProcessRouter, key: "work-process" },
    { path: "/about-us", route: about_route_1.aboutUsRouter, key: "aboutUs" },
    {
        path: "/enquiries-contacts",
        route: contacts_route_1.contactRouter,
        key: "contact-enquires",
    },
    { path: "/enquiries", route: enquiryForm_route_1.enquiryRouter, key: "contact-enquires" },
    { path: "/career", route: career_route_1.careerRouter, key: "career" },
    { path: "/career-form", route: careerForm_route_1.careerApplicationRouter, key: "job-enquires" },
    {
        path: "/career-benifits",
        route: careerBenifits_route_1.careerBenefitsRouter,
        key: "career-benifits",
    },
    { path: "/work-culture", route: workClucture_route_1.workCultureRouter, key: "work-clucture" },
    { path: "/ledership", route: leadership_route_1.leadershipRouter, key: "leadership" },
    { path: "/our-team", route: ourTeam_route_1.ourTeamRouter, key: "our-team" },
    { path: "/awards", route: awards_route_1.awardsRouter, key: "awards" },
    { path: "/testimonials", route: testimonials_route_1.testimonialsRouter, key: "testimonials" },
    { path: "/faq", route: faq_route_1.faqRouter, key: "faq" },
    {
        path: "/privacy-policy",
        route: privacypolicy_route_1.privacyPolicyRouter,
        key: "privacy-policy",
    },
    {
        path: "/terms-and-conditions",
        route: terms_route_1.termsRouter,
        key: "terms-and-conditions",
    },
    { path: "/how-to-order", route: howToOrders_route_1.howToOrderRouter, key: "settings" },
    { path: "/services", route: services_router_1.servicesRouter, key: "services-list" },
    { path: "/industries", route: industries_router_1.industriesRouter, key: "industry-list" },
    { path: "/seo-pages", route: seoPages_route_1.seoPagesRouter, key: "seo-pages" },
    { path: "/settings", route: general_settings_routes_1.generalSettingsRouter, key: "settings" },
];
// in forms ko public website se koi bhi bhej sakta hai, par padh nahi sakta
const PUBLIC_FORMS = ["/enquiries-contacts", "/enquiries", "/career-form"];
const guard = (path, key) => (req, res, next) => {
    const isForm = PUBLIC_FORMS.includes(path);
    const isRead = req.method === "GET" || req.method === "HEAD";
    // website ka content sab padh sakte hain
    if (isRead && !isForm)
        return next();
    // public form submit
    if (req.method === "POST" && isForm && req.path === "/")
        return next();
    const action = req.method === "POST"
        ? "add"
        : req.method === "DELETE"
            ? "delete"
            : "edit";
    const permission = isRead ? key : `${key}:${action}`;
    (0, role_controller_1.protect)(req, res, () => (0, role_controller_1.authorize)(permission)(req, res, next));
};
moduleRoutes.forEach(({ path, route, key }) => {
    if (key)
        router.use(path, guard(path, key), route);
    else
        router.use(path, route);
});
exports.default = router;
