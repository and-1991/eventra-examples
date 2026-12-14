import router from "@adonisjs/core/services/router";

router.use([() => import("#middleware/eventra_middleware")]);
