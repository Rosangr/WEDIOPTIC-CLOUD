package com.opticafalcon.api;

import jakarta.ws.rs.ApplicationPath;
import jakarta.ws.rs.core.Application;

/** Expone todos los recursos REST bajo /api (Jakarta RESTful Web Services). */
@ApplicationPath("api")
public class ApiApplication extends Application {
}
