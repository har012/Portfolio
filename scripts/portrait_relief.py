"""Grayscale portrait study drawn from the front and profile sittings.

Coordinates describe the drawing on a portrait easel. The visible crop and
the head silhouette define the lighting field independently of any photograph.
"""
import cv2
import numpy as np
from fontTools.pens.basePen import BasePen
from fontTools.svgLib.path import parse_path

HEIGHT, WIDTH = 1024, 820
ORIGIN = np.array([54, 275])
Y, X = np.mgrid[:HEIGHT, :WIDTH].astype(np.float32)
X += ORIGIN[0]
Y += ORIGIN[1]


class Contour(BasePen):
    """Flatten the artist's quadratic and cubic paths for the raster masks."""
    def __init__(self):
        super().__init__(None)
        self.points = []

    def _moveTo(self, point):
        self.points.append(point)

    _lineTo = _moveTo

    def _qCurveToOne(self, control, end):
        a, b, c = map(np.asarray, [self.points[-1], control, end])
        for t in np.linspace(0, 1, 20)[1:]:
            self.points.append((1-t)**2*a + 2*(1-t)*t*b + t*t*c)

    def _curveToOne(self, c1, c2, end):
        a, b, c, d = map(np.asarray, [self.points[-1], c1, c2, end])
        for t in np.linspace(0, 1, 26)[1:]:
            self.points.append((1-t)**3*a + 3*(1-t)**2*t*b + 3*(1-t)*t*t*c + t**3*d)

    def _closePath(self):
        pass


def mask(path, stroke=0, softness=0):
    pen = Contour()
    parse_path(path, pen)
    vertices = np.rint((np.array(pen.points) - ORIGIN)*16).astype(np.int32)
    layer = np.zeros((HEIGHT, WIDTH), np.uint8)
    if stroke:
        cv2.polylines(layer, [vertices], False, 255, stroke, cv2.LINE_AA, 4)
    else:
        cv2.fillPoly(layer, [vertices], 255, cv2.LINE_AA, 4)
    if softness:
        layer = cv2.GaussianBlur(layer, (0,0), softness)
    return layer.astype(np.float32)/255


def pool(cx, cy, rx, ry, tilt=0):
    return np.exp(-((X-cx-(Y-cy)*tilt)/rx)**2-((Y-cy)/ry)**2)


def draw_portrait():
    rng = np.random.default_rng(1809)
    light = np.zeros_like(X)
    silhouette = np.zeros_like(X)

    def lay(area, value, opacity=1):
        alpha = area * opacity
        light[:] += alpha * (value-light)

    def form(path, value):
        area = mask(path)
        np.maximum(silhouette, area, out=silhouette)
        lay(area, value)
        return area

    def mark(path, value, stroke=0, softness=0, opacity=1, clip=1):
        lay(mask(path, stroke, softness)*clip, value, opacity)

    def fibers(curves, clip):
        # Rasterize the fine locks together; highlights follow the hand-drawn flow.
        strokes = np.zeros((HEIGHT, WIDTH), np.uint8)
        for start, c1, c2, end, spread in curves:
            anchors = np.array([start, c1, c2, end], dtype=float)
            for offset in np.linspace(-1,1,48):
                pts = anchors + offset*np.array(spread) + rng.normal(0,2,(4,2))
                t = np.linspace(0,1,48)[:,None]
                line = (1-t)**3*pts[0]+3*(1-t)**2*t*pts[1]+3*(1-t)*t**2*pts[2]+t**3*pts[3]
                cv2.polylines(strokes,[np.rint((line-ORIGIN)*16).astype(np.int32)],False,
                              int(rng.integers(35,185)),int(rng.choice([1,1,2])),cv2.LINE_AA,4)
        lay(clip*strokes.astype(np.float32)/255, light+30)

    # The neck passes behind the jaw. Its light tapers down to the black field.
    form("M347 1004 C362 1070 365 1160 350 1214 Q470 1267 624 1203 C613 1148 627 1078 646 1012 Z",
         56 + 64*pool(437,1157,118,110) - 29*pool(489,1103,130,30))
    hair = form("M306 970 C271 958 283 930 270 915 Q232 904 230 860 Q210 844 224 817 "
        "C186 803 193 765 194 738 C172 700 190 630 208 599 Q223 550 254 517 "
        "C266 474 295 453 327 444 Q358 416 404 410 Q453 367 503 380 "
        "C541 369 572 388 604 403 Q662 418 690 463 Q731 486 739 550 "
        "C762 586 759 638 748 677 Q763 729 736 796 Q745 839 717 874 "
        "Q731 911 706 921 Q733 939 700 961 Q714 985 676 1002 Q635 1007 617 1031 "
        "Q446 1063 319 1013 Q295 1000 306 970 Z",
        13+46*pool(330,552,175,146,-.43)+29*pool(588,438,124,57,.46)+24*pool(703,717,45,205))
    fibers([
        ((301,706),(231,613),(267,501),(362,436),[(1,18),(29,-9),(24,0),(38,-10)]),
        ((304,659),(265,566),(320,465),(437,405),[(7,32),(25,4),(36,-3),(39,-12)]),
        ((345,578),(305,511),(374,449),(491,385),[(37,-10),(28,3),(40,-2),(30,2)]),
        ((421,556),(373,485),(454,426),(526,383),[(37,-10),(42,-5),(30,2),(17,8)]),
        ((479,546),(467,472),(514,422),(553,390),[(32,2),(25,-2),(22,6),(13,8)]),
        ((509,545),(547,472),(594,453),(577,397),[(27,11),(26,2),(24,12),(19,5)]),
        ((552,554),(618,508),(661,470),(623,423),[(33,11),(20,19),(23,20),(24,12)]),
        ((599,573),(681,541),(701,511),(678,467),[(18,17),(19,24),(16,24),(15,18)]),
        ((641,609),(718,588),(740,552),(710,506),[(16,23),(14,29),(10,22),(15,21)]),
        ((666,682),(716,647),(750,606),(740,571),[(7,39),(13,39),(10,30),(6,18)]),
        ((261,834),(227,779),(227,710),(202,670),[(13,30),(15,23),(16,-8),(4,-35)]),
        ((669,938),(727,909),(704,873),(743,809),[(12,23),(13,26),(13,-5),(5,-20)]),
    ], hair)

    for ear_x, side in [(264,1),(703,-1)]:
        def earpoint(dx,dy):
            return f"{ear_x+side*dx} {810+dy}"
        ear_path = ("M"+earpoint(42,-14)+" C"+earpoint(9,-45)+" "+earpoint(-8,-18)+" "+earpoint(1,16)
                    +" Q"+earpoint(5,64)+" "+earpoint(38,85)+" Q"+earpoint(54,88)+" "+earpoint(54,47)+" Z")
        ear=form(ear_path,61+75*pool(ear_x+side*23,848,30,63))
        mark("M"+earpoint(9,-4)+" Q"+earpoint(13,-19)+" "+earpoint(34,12)+" Q"+earpoint(3,2)+" "+earpoint(25,42),
             56,4,2,clip=ear)

    # Continuous cheek, forehead and muzzle planes under the drawn features.
    face_path = ("M291 730 Q280 683 312 623 C334 562 390 542 439 539 "
        "Q488 523 520 534 C595 536 643 568 657 628 Q673 673 669 726 "
        "C673 780 666 863 653 915 Q644 966 621 1006 C605 1038 573 1064 543 1080 "
        "Q502 1106 462 1103 C423 1100 394 1086 370 1061 Q329 1023 315 970 "
        "Q299 926 299 884 C286 825 281 773 291 730 Z")
    tone = (92 + 109*pool(417,662,192,247) + 30*pool(379,631,94,130)
            + 64*pool(376,851,83,57,-.38) + 46*pool(585,845,77,67,.4)
            + 62*pool(460,941,114,80) + 91*pool(469,1042,96,58)
            - 77*pool(380,762,81,44) - 65*pool(578,758,85,44)
            - 31*pool(328,936,40,95,-.18) - 26*pool(624,934,43,86,.18)
            - 30*pool(486,993,84,19) - 21*pool(479,697,23,58))
    face=form(face_path,tone)
    mark("M301 693 C335 583 393 557 448 549 Q505 528 562 553",47,13,11,.55,face)
    mark("M611 586 Q672 660 650 742",66,19,15,.62,face)
    mark("M431 885 C421 904 399 920 391 954",82,4,6,.45,face)
    mark("M536 884 Q563 911 585 950",69,4,6,.47,face)

    # Eyes are individually placed and slightly different in height and opening.
    for cx, cy, ex, tilt in [(381,774,46,-2),(572,770,44,1)]:
        def point(dx,dy):
            return f"{cx+dx} {cy+dy+tilt*dx/ex:.2f}"
        def eyelid(top,bottom):
            return ("M"+point(-ex,2)+" C"+point(-26,top)+" "+point(10,top-4)+" "+point(ex,0)
                    +" Q"+point(1,bottom)+" "+point(-ex,2)+" Z")
        mark("M"+point(-ex-4,-6)+" Q"+point(-4,-35)+" "+point(ex+2,-6),67,4,2,.67,face)
        aperture=mask(eyelid(-16,22))*face
        lay(aperture,149+52*pool(cx-19,cy+2,36,14))
        iris=np.hypot(X-cx,Y-cy+2)
        lay(np.clip(16-iris,0,1)*aperture,39+26*pool(cx+2,cy+7,9,9))
        lay(np.clip(7.6-iris,0,1)*aperture,14)
        lay(pool(cx-4,cy-6,2.8,3.5)*aperture,234)
        mark("M"+point(-ex,2)+" C"+point(-26,-16)+" "+point(10,-20)+" "+point(ex,0),37,3,1,clip=face)
        mark("M"+point(-ex+5,7)+" Q"+point(3,26)+" "+point(ex-2,5),77,2,1,.7,face)
        mark("M"+point(-ex+2,17)+" Q"+point(8,37)+" "+point(ex+4,11),112,4,3,.45,face)
    mark("M309 732 Q339 694 376 695 Q402 696 433 716 L436 731 Q403 716 373 713 Q347 710 309 732 Z",47,softness=2,clip=face)
    mark("M514 725 Q539 699 571 694 C597 691 628 700 643 717 Q608 708 587 710 Q551 710 515 735 Z",40,softness=2,clip=face)

    # Shape the bridge in relief first, then turn the nostril rims into shadow.
    nose=(70*pool(467,813,24,65,.05) + 40*pool(475,864,38,31)
          - 37*pool(440,832,10,49,-.17) - 49*pool(510,833,12,49,.23)
          + 31*pool(439,873,17,15) + 20*pool(516,873,17,14)
          - 53*pool(479,906,44,16))
    light[:] += face*nose
    mark("M437 854 C426 873 429 889 440 894 Q448 898 457 891",88,4,2,.8,face)
    mark("M510 852 C527 862 533 882 522 891 Q514 897 505 891",71,4,2,.84,face)
    mark("M443 890 C444 880 458 882 465 892 Q453 887 449 895 Z",39,softness=1.6,clip=face)
    mark("M492 893 C499 881 511 880 518 887 Q513 886 504 895 Z",36,softness=1.7,clip=face)
    mark("M463 890 Q477 904 492 890",72,3,2,.67,face)
    light[:] += face*(13*pool(465,914,5,13)-16*pool(482,913,6,12))

    mark("M398 966 Q429 956 453 951 Q470 954 480 957 Q492 951 507 951 Q536 953 566 965 Q540 979 491 981 Q438 982 398 966 Z",
         100+37*pool(458,963,48,9),softness=1.4,clip=face)
    mark("M403 967 Q450 973 478 966 Q502 971 561 965 Q540 991 488 995 Q435 995 403 967 Z",
         108+63*pool(465,978,47,10),softness=1.5,clip=face)
    mark("M405 966 Q438 972 477 966 Q504 972 562 964",46,3,1.3,clip=face)
    moustache = mask("M384 982 Q379 956 397 933 Q418 915 462 906 Q476 907 479 916 "
         "Q486 907 501 907 Q547 914 573 936 Q593 957 595 985 Q584 970 569 963 "
         "C541 958 515 951 496 943 Q485 939 479 938 Q466 950 440 956 Q402 957 384 982 Z",softness=2)*face
    lay(moustache,23+25*pool(440,930,50,22))
    mark("M383 968 Q373 987 389 998",34,4,2,.68,face)
    mark("M445 1006 Q473 1012 508 1001 Q497 1022 478 1023 Q458 1021 445 1006 Z",50,softness=3,clip=face)
    chinshadow=mask("M314 944 Q327 990 354 1025 C390 1071 428 1080 474 1082 Q556 1082 610 1011 "
         "L635 970 Q617 1041 553 1081 Q478 1134 405 1091 Q335 1055 314 976 Z",softness=3)*face
    lay(chinshadow,33+23*pool(397,1058,64,34))
    for k in range(2):
        side=1 if k else -1
        for i in range(62):
            u=i/61
            sx=479+side*(6+96*u)
            sy=914+25*u*u+rng.uniform(-4,5)
            dx=side*(4+8*u)
            # Fine moustache grain follows the taper around the corners of the lips.
            cv2.line(light,(round(sx-ORIGIN[0]),round(sy-ORIGIN[1])),
                     (round(sx+dx-ORIGIN[0]),round(sy+9+5*u-ORIGIN[1])),
                     float(rng.uniform(32,67)),1)

    # Clear lenses. Only the drawn bridge, rims and temples cover the eyes.
    rims = ["M279 750 Q305 740 349 738 Q396 735 436 746 Q462 750 462 767 "
            "Q459 810 438 839 Q425 854 375 854 Q328 856 312 842 Q302 828 296 790 L291 763 Q284 763 279 762 Z",
            "M501 765 Q505 749 531 742 Q573 732 636 736 Q668 736 685 742 L686 756 Q677 758 674 769 "
            "Q673 813 658 836 Q644 849 592 850 Q549 850 531 840 Q516 826 508 791 Z"]
    for rim in rims:
        mark(rim,56,10,4,.6)
        mark(rim,30,6,.45)
    mark("M457 760 Q477 747 505 760",27,9,.7)
    mark("M279 751 L272 755 L272 767 L291 765",33,5,.7)
    mark("M681 744 L693 744 L690 759 L676 761",37,5,.7)
    mark("M296 748 Q360 733 421 744",133,2,1,.78)
    mark("M521 748 Q571 732 654 739",130,2,1,.72)

    # Feather inward from the true silhouette. Every exterior sample is zero.
    distance = cv2.distanceTransform((silhouette>.5).astype(np.uint8),cv2.DIST_L2,5)
    edge = np.clip(distance/25,0,1)**.85
    neckfade = np.clip((1194-Y)/120,0,1)**1.45
    return np.clip(light/255,0,1)*silhouette*edge*neckfade
