// Home Station: carcasa de prototipo. Unidades en mm.
// Ejes: x hacia la derecha y y hacia arriba (vista frontal), z del vidrio hacia atrás.
// pieza: "frente", "caja", "bandeja", "pie", "equipo", "prueba" o "todo"
pieza = "todo";

/* Medidas por confirmar con regla */
placa_x = 121.11;   // ancho de la placa azul
placa_y = 77.93;    // alto de la placa azul
grosor  = 26.7;     // del vidrio a lo que más sobresale detrás de la Pi
pantalla_z = 6.8;   // del vidrio a la cara trasera de la placa azul
imagen_y = 41.1;    // centro de la imagen desde el borde inferior de la placa

/* Power bank: espacio máximo */
pb_x = 122; pb_y = 27; pb_z = 74;

/* Construcción */
pared = 2.4; labio = 1.6; juego = 0.4; calce = 0.25;
aire = 3.4;         // espacio detrás de la Pi
arriba = 18;        // espacio para los conectores
ventana = [110.7, 67.4];

$fn = 40; e = 0.01;
ix = juego + labio + calce;            // holgura hasta la pared interior
x0 = -ix - pared; x1 = placa_x + ix + pared;
y0 = -ix - pared; y1 = placa_y + arriba + pared;
z_placa = pared + pantalla_z;
z_pi = pared + grosor - 2.5;           // cara trasera de la placa de la Pi
z_in = pared + grosor + aire;
z_fin = z_in + pared;
pi_x = 84.7; pi_y = 77.4;              // borde microSD y borde de conectores
torn = [[5.2, placa_y + 10], [placa_x - 5.2, placa_y + 10]];
rieles = [25, 96];
fan = [104, 44];

module bloque(a, b, r = 4) {           // prisma con esquinas redondeadas en xy
  translate([0, 0, a[2]]) linear_extrude(b[2] - a[2])
    translate([a[0] + r, a[1] + r]) offset(r) square([b[0] - a[0] - 2*r, b[1] - a[1] - 2*r]);
}
module caja(a, b) translate(a) cube(b - a);
module riel(g = 0, z1, z2) translate([0, 0, z1]) linear_extrude(z2 - z1)
  polygon([[-4 - g, 0.1], [4 + g, 0.1], [4 + g, 0], [6 + g, -4 - g], [-6 - g, -4 - g], [-4 - g, 0]]);

module frente() {
  difference() {
    union() {
      bloque([x0, y0, 0], [x1, y1, pared]);
      // Labio que entra en la caja
      difference() {
        bloque([x0 + pared + calce, y0 + pared + calce, pared - e], [x1 - pared - calce, y1 - pared - calce, pared + 6], 2);
        bloque([-juego, -juego, 0], [placa_x + juego, y1 - pared - calce - labio, 20], 0.5);
        caja([32, placa_y + 2, pared], [87, y1 + 1, 20]);
      }
      // Cierra la abertura de los USB por delante
      caja([x0, 20.8, pared - e], [-juego, 78.2, pared + 6.2]);
      // Topes sobre la placa
      for (x = [6, 94]) caja([x, placa_y + juego, pared - e], [x + 20, placa_y + juego + 2, pared + 5.5]);
      for (p = torn) translate([p[0], p[1], pared - e]) cylinder(r = 4, h = 11.6);
      // Dientes inferiores
      for (x = [12, 60, 109]) hull() {
        caja([x - 5, y0 + pared + calce, 4.2], [x + 5, y0 + pared + calce + 1, 6.8]);
        caja([x - 5, y0 + pared + calce - 0.8, 5], [x + 5, y0 + pared + calce, 6]);
      }
    }
    // Ventana con bisel
    translate([placa_x/2, imagen_y, 0]) hull() {
      translate([0, 0, pared]) cube([ventana[0], ventana[1], e], center = true);
      translate([0, 0, 0.8]) cube([ventana[0], ventana[1], e], center = true);
      translate([0, 0, -e]) cube([ventana[0] + 1.6, ventana[1] + 1.6, e], center = true);
    }
    translate([placa_x/2, imagen_y, pared]) cube([ventana[0], ventana[1], 1], center = true);
    for (p = torn) translate([p[0], p[1], 4]) cylinder(d = 2.5, h = 20);
  }
}

module trasera() {
  difference() {
    union() {
      difference() {
        bloque([x0, y0, pared], [x1, y1, z_fin]);
        bloque([x0 + pared, y0 + pared, 0], [x1 - pared, y1 - pared, z_in], 2);
      }
      for (p = torn) {
        translate([p[0], p[1], 14.2]) cylinder(r = 4.8, h = z_in - 14.2 + e);
        caja([p[0] - 1, p[1], 14.2], [p[0] + 1, y1 - 1, z_in + e]);
      }
      // Apoyos de la pantalla
      for (p = [[4, 4.7, x0 + 1], [placa_x - 4.5, 4.7, x1 - 1], [placa_x - 4.5, 74, x1 - 1]]) {
        translate([p[0], p[1], z_placa + 0.3]) cylinder(r = 3, h = z_in - z_placa - 0.3 + e);
        caja([min(p[0], p[2]), p[1] - 0.8, z_placa + 0.3], [max(p[0], p[2]), p[1] + 0.8, z_in + e]);
      }
      // Apoyos de la Pi, bajo sus cuatro agujeros
      for (x = [pi_x - 61.5, pi_x - 3.5], y = [pi_y - 3.5, pi_y - 52.5])
        translate([x, y, z_pi + 0.3]) cylinder(r = 3, h = z_in - z_pi - 0.3 + e);
      for (x = rieles) translate([x, y0, 0]) riel(0, pared, z_fin);
    }
    for (p = torn) {
      translate([p[0], p[1], 0]) cylinder(d = 3.4, h = 60);
      translate([p[0], p[1], 19.2]) cylinder(d = 6.4, h = 60);
    }
    caja([x0 - 1, 20.5, 0], [x0 + pared + e, 78.5, pared + grosor]);      // USB y Ethernet
    caja([34, y1 - pared - e, 0], [85, y1 + 1, z_in - 2]);                // HDMI y USB-C
    for (x = [12, 60, 109]) caja([x - 5.5, y0 + pared - 1.05, 4], [x + 5.5, y0 + pared + 1, 7]);
    for (x = [30:5:75]) bloque([x - 1.25, 30, z_in - 1], [x + 1.25, 68, z_fin + 1], 1.2);
    for (y = [26:6:62]) caja([x1 - pared - 1, y, 13], [x1 + 1, y + 2.5, z_in - 3]);
    // Ventilador de 30 mm
    for (a = [-12, 12], b = [-12, 12]) translate([fan[0] + a, fan[1] + b, z_in - 1]) cylinder(d = 3.3, h = 9);
    intersection() {
      translate([fan[0], fan[1], z_in - 1]) cylinder(d = 27, h = 9);
      for (y = [-12:4.5:15]) caja([fan[0] - 20, fan[1] + y - 1.5, z_in - 1], [fan[0] + 20, fan[1] + y + 1.5, z_fin + 1]);
    }
    bloque([112, 9.5, z_in - 1], [119, 18.5, z_fin + 1], 1.5);             // interruptor Backlight
  }
}

ty = y0;                                 // plano de contacto con la caja
techo = 7; base = 2.6;
bz = base + pb_z + 2;
module bandeja() {
  cy1 = ty - techo; cy0 = cy1 - pb_y;
  cx = (x0 + x1)/2;
  difference() {
    bloque([x0, cy0 - base, 0], [x1, ty, bz]);
    caja([cx - pb_x/2, cy0, base], [cx + pb_x/2, cy1, bz + 1]);
    for (x = rieles) translate([x, ty, 0]) riel(calce, -1, z_fin + 0.3);
    for (s = [x0 - 1, x1 - 8]) bloque([s, cy0 + 3, 16], [s + 9, cy1 - 3, 62], 3);  // cables
    bloque([cx - 30, cy0 + 9, -1], [cx + 30, cy0 + 18, base + 1], 4);                 // luces
  }
  hull() {                                // retén trasero
    caja([cx - 25, cy0 - e, bz - 3], [cx + 25, cy0 + 0.1, bz]);
    caja([cx - 25, cy0 - e, bz - 1], [cx + 25, cy0 + 1, bz - 0.5]);
  }
}

// Pie de la fase 1: sin power bank, usa los mismos rieles que la bandeja
module pie() difference() {
  bloque([x0, ty - 10, 0], [x1, ty, 80], 2);
  for (x = rieles) translate([x, ty, 0]) riel(calce, -1, z_fin + 0.3);
}

// Equipo aproximado, para ver el conjunto y comprobar choques
module equipo() {
  color("#111") caja([0.2, 1, pared + 0.05], [placa_x - 0.2, 76.9, pared + 4.8]);
  color("#1450a0") caja([0, 0, pared + 4.8], [placa_x, placa_y, pared + 6.5]);
  color("#1b7a3d") caja([pi_x - 85, pi_y - 56, z_pi - 1.4], [pi_x, pi_y, z_pi]);
  color("#bbb") {
    for (y = [9, 27]) caja([-3.3, pi_y - y - 7.4, z_pi - 17.3], [14, pi_y - y + 7.4, z_pi - 1.4]);
    caja([-3.3, pi_y - 45.75 - 8, z_pi - 15], [18, pi_y - 45.75 + 8, z_pi - 1.4]);
    caja([pi_x, pi_y - 34, z_pi], [pi_x + 2.5, pi_y - 22, z_pi + 1.5]);
    caja([45.45, 66, pared + 6.5], [59.95, placa_y + 1, pared + 12.5]);
    caja([69, pi_y - 7, z_pi - 4.6], [78, pi_y + 1.3, z_pi - 1.4]);
    for (x = [45.2, 58.7]) caja([x - 3.5, pi_y - 7, z_pi - 4.6], [x + 3.5, pi_y + 1.3, z_pi - 1.4]);
  }
  color("#333") caja([fan[0] - 15, fan[1] - 15, z_in - 10], [fan[0] + 15, fan[1] + 15, z_in - 0.05]);
  color("#333") caja([44, 21.5, pared + 6.5], [78, 27, z_pi - 1.4]);
}
module banco() { cx = (x0 + x1)/2; cy = ty - techo - pb_y; bloque([cx - 60, cy + 0.1, base + 0.5], [cx + 60, cy + 26, base + 72.5]); }
// Marco recortado: se imprime primero para comprobar el calce
module prueba() intersection() { frente(); caja([x0 - 1, y0 - 1, 0], [x1 + 1, y1 + 1, pared + 3]); }

// Con z hacia atrás los ejes quedan en espejo: aquí se corrige para imprimir bien.
module salida() {
  if (pieza == "frente") frente();
  if (pieza == "prueba") prueba();
  if (pieza == "caja") translate([0, 0, z_fin]) rotate([180, 0, 0]) trasera();
  if (pieza == "bandeja") bandeja();
  if (pieza == "pie") pie();
  if (pieza == "c6") intersection() { pie(); union() { trasera(); frente(); } }
  if (pieza == "caja_v") trasera();
  if (pieza == "equipo") equipo();
  if (pieza == "banco") banco();
  if (pieza == "c1") intersection() { frente(); trasera(); }
  if (pieza == "c2") intersection() { frente(); equipo(); }
  if (pieza == "c3") intersection() { trasera(); equipo(); }
  if (pieza == "c4") intersection() { bandeja(); union() { trasera(); frente(); } }
  if (pieza == "c5") intersection() { bandeja(); banco(); }
  if (pieza == "todo") { frente(); trasera(); bandeja(); equipo(); }
}
mirror([1, 0, 0]) salida();
