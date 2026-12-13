// Geometry is in the 1592 × 900 coordinate system of the Banksia Avenue views.
// Keep room, surface and option order stable for saved selection schedules.
// A finish is calibrated to each surface's light. null keeps the original pixels.
const residenceRooms = (() => {
  const oak = ['Natural oak', 'Chalk white', 'Walnut'];
  const paint = ['Warm white', 'Soft sage', 'Stone grey'];
  const paintTones = [null, [151, 164, 136], [152, 148, 141]];
  const flooring = ['Light oak', 'Smoked oak'];
  const circle = (x, y, r) =>
    'M' + (x-r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 1 ' + 2*r + ' 0a' + r + ' ' + r + ' 0 1 1 -' + 2*r + ' 0Z';
  const shower = 'M1365 32Q1356 32 1359 26Q1370 20 1382 26Q1384 32 1376 33L1376 118C1454 118 1464 153 1370 155C1274 159 1303 122 1365 119Z';
  const mixer = circle(1311, 428, 17) + 'M1314 426H1319V457H1314Z';
  const taps = [454,498,534,889,927,968].map(x=>circle(x,431,10.5)).join('') +
    'M498 435Q490 434 490 441L489 464H479L480 444Q480 423 498 428Z' +
    'M926 424Q943 420 944 453V464H934L934 444Q934 433 926 433Z';
  return [
    {
      name:'Bathroom', image:'vanity',
      surfaces:[
        {
          name:'Wall tiles', options:['Warm limestone','White porcelain','Charcoal stone'],
          detail:[1381,352,420],
          zones:[{
            path:'M1245 77H1426L1546 0H1571L1568 797L1424 715H1245Z',
            exclude:shower + mixer,
            mid:147, tones:[[179,158,134],[215,207,195],[62,58,54]]
          }]
        },
        {
          name:'Vanity', options:oak, detail:[707,615,655],
          zones:[{
            path:'M219 560H1184V722H220Z',
            exclude:'M225 638H1178V643H225Z M704 562H706V722H704Z',
            mid:89, tones:[[178,133,90],[218,209,195,0.26],null]
          }]
        },
        {
          name:'Tapware', options:['Brushed brass','Brushed nickel','Matte black'],
          detail:[494,442,247],
          zones:[{
            path:shower + mixer + taps, mid:144,
            tones:[null,[164,166,166],[39,37,35,0.85]]
          }]
        }
      ]
    },
    {
      name:'Bedroom', image:'bedroom',
      surfaces:[
        {
          name:'Flooring', options:[...flooring,'Wool carpet'], detail:[1254,808,472],
          zones:[{
            path:'M403 566L455 563L457 580L549 572L559 589L438 600L461 900H377L403 722Z' +
                 ' M1015 538.5L1408 677.5Q1408 721 1431 722Q1463 737 1499 734L1499 782Q1426 777 1436 900H855L1447 771L1013 573Q1022 555 1015 540Z',
            mid:191, tones:[null,[120,86,66],[168,157,143]], texture:'wool'
          }]
        },
        {
          name:'Wall finish', options:paint, detail:[770,287,510],
          zones:[{
            path:'M404 154L951 193L1565 0H1592V95L1018 223V470L1592 603V690Q1551 683 1532 692V604L1509 594L1410 588L1408 594L1408 678L1015 539Q1013 523 1002 518L926 491V469L904 463V416L871 416V461L847 464V468L843 466V382Q843 375 836 375L536 378Q527 378 527 386V478L514 479V427H478V481L454 482L455 563L404 566Z',
            exclude:'M868 259L936 263V365H868Z',
            mid:208, tones:paintTones, foliage:(x,y) => x>1395 && y>550
          }]
        },
        {
          name:'Wardrobe joinery', options:oak, detail:[255,483,470],
          zones:[{
            path:'M0 0H356L403 111L404 721L377 900H72L25 507L0 508Z',
            exclude:'M317 395H330V693H318Z M377 373H384V550H377Z',
            mid:113, tones:[[182,140,98],[220,211,198,0.34],[92,58,38]]
          }]
        }
      ]
    },
    {
      name:'Living & dining', image:'living',
      surfaces:[
        {
          name:'Flooring', options:[...flooring,'Polished concrete'], detail:[1324,770,612],
          zones:[{
            path:'M0 595L350 555L351 608L358 613L304 626L603 900H0Z' +
                 ' M836 537L1030 568L989 582Q948 559 869 588L855 590Q875 566 836 554Z' +
                 ' M1207 607L1232 597L1443 634Q1447 672 1477 676Q1525 687 1552 679L1564 655L1592 661V900H864L974 830L983 819L1125 702L1137 704L1201 648Z',
            exclude:'M7 581H14L17 645H11Z M18 580H24L28 621H22Z M33 579H60V625H49L50 669H36Z',
            mid:193, tones:[null,[115,83,63],[150,148,142]], texture:'concrete'
          }]
        },
        {
          name:'Wall finish', options:paint, detail:[746,316,558],
          zones:[{
            path:'M0 173L718 261L1592 99V661L1564 655Q1572 616 1568 572Q1555 559 1504 560Q1455 556 1444 564L1443 634L1232 597V501L824 464L801 465V478L766 475L762 448Q761 443 753 444L664 451L664 290L212 247L216 499L371 486V491H357L350 494V555L60 589L58 517L71 491L8 494L6 473L0 471Z',
            exclude:'M825 282L1282 224L1282 498L825 464V380H793V341H825Z M0 272L124 282V431L0 435Z',
            mid:218, tones:paintTones, foliage:(x,y) => x>1360 && y>287 && y<573
          }]
        },
        {
          name:'Joinery', options:oak, detail:[998,515,486],
          zones:[{
            path:'M802 466L827 464L1232 501V588L1207 599Q1211 519 1204 501Q1183 485 1146 499Q1099 510 1097 527L1095 565Q1056 554 1030 566L837 532L835 485Q833 481 802 478Z',
            mid:91, tones:[[178,134,91],[218,208,192,0.35],null]
          }]
        }
      ]
    },
    {
      name:'Outdoor living', image:'pool',
      surfaces:[
        {
          name:'Decking', options:['Spotted gum','Natural timber','Composite charcoal'],
          detail:[1186,504,594],
          zones:[{
            path:'M835 510L948 493L1020 483V514L1052 517V537L1075 539V520L1217 504L1216 486L1380 479L1445 485L1445 491L1099 550L835 515Z',
            exclude:'M953 500Q982 467 1013 494Q1013 519 985 516Q957 517 953 500Z M1234 464H1274V484H1234Z M1303 466H1347V492H1303Z M1346 464H1381V487H1346Z M1278 460H1288V487H1278Z',
            mid:142, tones:[[151,91,56],[206,165,110],[65,64,61]]
          }]
        },
        {
          name:'Paving', options:['Warm limestone','Grey concrete','Sandstone'],
          detail:[435,781,637],
          zones:[{
            path:'M103 617L917 532L1446 600Q920 781 481 900H326Z',
            exclude:'M184 627L917 543L1366 598L438 842Z',
            mid:211, tones:[null,[132,134,133],[194,148,90]]
          }]
        },
        {
          name:'External accents', options:['Natural timber','Charcoal','Warm white'],
          detail:[1044,325,595],
          zones:[{
            path:'M159 281L244 192L886 259L1064 239L1460 307V322L1064 266L878 288L244 232L159 308Z' +
                 ' M1052 266H1075V538L1052 536Z M1445 322L1457 321V490L1445 489Z',
            mid:70, tones:[[155,110,70],[56,55,54],[213,202,186,0.55]],
            exclude:'M239 182L262 186L257 200L247 199Z M329 190L335 209L344 196Z'
          }]
        }
      ]
    },
    {
      name:'Exterior', image:'exterior_front',
      surfaces:[
        {
          name:'Facade', options:['Warm white','Stone grey','Charcoal'], detail:[747,467,692],
          zones:[{
            path:'M69 358H971L971 539L945 539Q901 552 903 597L69 632Z M1157 357H1351L1348 571L1157 576Z',
            exclude:'M175 395L562 393V566L176 571Z M1233 396H1305V454H1233Z',
            mid:206, tones:[null,[151,147,140],[70,68,66]], foliage:(x,y) => x<974 && y>530
          }]
        },
        {
          name:'Cladding', options:['Natural timber','Spotted gum','Chalk white'], detail:[1060,462,431],
          zones:[{
            path:'M971 358H1157V577L1105 578V396H1019V546L994 539L971 538Z',
            mid:106, tones:[[179,137,89],[144,79,40],[217,209,191,0.46]]
          }]
        },
        {
          name:'Window frames', options:['Matte black','Charcoal','Brushed nickel'],
          detail:[370,482,570],
          zones:[{
            path:'M175 395L562 393V566L176 571Z M1233 396H1305V454H1233Z',
            exclude:'M181 402L371 401V563L183 566Z M378 401L556 400V560L379 563Z M1235 403H1296V446H1235Z',
            mid:25, tones:[null,[74,73,71,0.57],[175,178,174,0.39]], foliage:(x,y) => y>558
          }]
        }
      ]
    }
  ];
})();
