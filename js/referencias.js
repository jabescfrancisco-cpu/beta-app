// Referências de método e de dados, no mesmo formato da base de estudos (ver estudos.js), para o relatório.
// Só se indica o DOI quando foi confirmado.

const A = (autores, ano, titulo, revista, volume, numero, paginas, doi) => ({ autores, ano, titulo, tipo: 'artigo', revista, volume, numero, paginas, doi });
const L = (autores, ano, titulo, editora, extra = {}) => ({ autores, ano, titulo, tipo: 'livro', editora, ...extra });

export const METODOS = {
  student: A(['Student'], 1908, 'The probable error of a mean', 'Biometrika', '6', '1', '1–25', '10.1093/biomet/6.1.1'),
  welch: A(['Welch, B. L.'], 1947, "The generalization of 'Student's' problem when several different population variances are involved", 'Biometrika', '34', '1–2', '28–35', '10.1093/biomet/34.1-2.28'),
  mannwhitney: A(['Mann, H. B.', 'Whitney, D. R.'], 1947, 'On a test of whether one of two random variables is stochastically larger than the other', 'The Annals of Mathematical Statistics', '18', '1', '50–60', '10.1214/aoms/1177730491'),
  wilcoxon: A(['Wilcoxon, F.'], 1945, 'Individual comparisons by ranking methods', 'Biometrics Bulletin', '1', '6', '80–83', '10.2307/3001968'),
  brownforsythe: A(['Brown, M. B.', 'Forsythe, A. B.'], 1974, 'Robust tests for the equality of variances', 'Journal of the American Statistical Association', '69', '346', '364–367', '10.1080/01621459.1974.10482955'),
  kruskal: A(['Kruskal, W. H.', 'Wallis, W. A.'], 1952, 'Use of ranks in one-criterion variance analysis', 'Journal of the American Statistical Association', '47', '260', '583–621', '10.1080/01621459.1952.10483441'),
  tukeyhsd: A(['Tukey, J. W.'], 1949, 'Comparing individual means in the analysis of variance', 'Biometrics', '5', '2', '99–114', '10.2307/3001913'),
  cohen: L(['Cohen, J.'], 1988, 'Statistical power analysis for the behavioral sciences', 'Lawrence Erlbaum Associates', { edicao: '2.ª ed.' }),
  pearson: A(['Pearson, K.'], 1900, 'On the criterion that a given system of deviations from the probable in the case of a correlated system of variables is such that it can be reasonably supposed to have arisen from random sampling', 'The London, Edinburgh, and Dublin Philosophical Magazine and Journal of Science', '50', '302', '157–175', '10.1080/14786440009463897'),
  cramer: L(['Cramér, H.'], 1946, 'Mathematical methods of statistics', 'Princeton University Press'),
  shapiro: A(['Shapiro, S. S.', 'Wilk, M. B.'], 1965, 'An analysis of variance test for normality (complete samples)', 'Biometrika', '52', '3–4', '591–611', '10.1093/biomet/52.3-4.591'),
  jarquebera: A(['Jarque, C. M.', 'Bera, A. K.'], 1980, 'Efficient tests for normality, homoscedasticity and serial independence of regression residuals', 'Economics Letters', '6', '3', '255–259', '10.1016/0165-1765(80)90024-5'),
  dagostino: A(["D'Agostino, R.", 'Pearson, E. S.'], 1973, 'Tests for departure from normality: Empirical results for the distributions of b2 and √b1', 'Biometrika', '60', '3', '613–622', '10.1093/biomet/60.3.613'),
  lilliefors: A(['Lilliefors, H. W.'], 1967, 'On the Kolmogorov-Smirnov test for normality with mean and variance unknown', 'Journal of the American Statistical Association', '62', '318', '399–402'),
  anderson: A(['Anderson, T. W.', 'Darling, D. A.'], 1952, 'Asymptotic theory of certain "goodness of fit" criteria based on stochastic processes', 'The Annals of Mathematical Statistics', '23', '2', '193–212', '10.1214/aoms/1177729437'),
  tukeyeda: L(['Tukey, J. W.'], 1977, 'Exploratory data analysis', 'Addison-Wesley'),
  spearman: A(['Spearman, C.'], 1904, 'The proof and measurement of association between two things', 'The American Journal of Psychology', '15', '1', '72–101', '10.2307/1412159'),
  kendall: A(['Kendall, M. G.'], 1938, 'A new measure of rank correlation', 'Biometrika', '30', '1–2', '81–93', '10.1093/biomet/30.1-2.81'),
  white: A(['White, H.'], 1980, 'A heteroskedasticity-consistent covariance matrix estimator and a direct test for heteroskedasticity', 'Econometrica', '48', '4', '817–838', '10.2307/1912934'),
  cameronmiller: A(['Cameron, A. C.', 'Miller, D. L.'], 2015, 'A practitioner’s guide to cluster-robust inference', 'Journal of Human Resources', '50', '2', '317–372', '10.3368/jhr.50.2.317'),
  neweywest: A(['Newey, W. K.', 'West, K. D.'], 1987, 'A simple, positive semi-definite, heteroskedasticity and autocorrelation consistent covariance matrix', 'Econometrica', '55', '3', '703–708', '10.2307/1913610'),
  breuschpagan: A(['Breusch, T. S.', 'Pagan, A. R.'], 1979, 'A simple test for heteroscedasticity and random coefficient variation', 'Econometrica', '47', '5', '1287–1294', '10.2307/1911963'),
  breusch: A(['Breusch, T. S.'], 1978, 'Testing for autocorrelation in dynamic linear models', 'Australian Economic Papers', '17', '31', '334–355', '10.1111/j.1467-8454.1978.tb00635.x'),
  godfrey: A(['Godfrey, L. G.'], 1978, 'Testing against general autoregressive and moving average error models when the regressors include lagged dependent variables', 'Econometrica', '46', '6', '1293–1301', '10.2307/1913829'),
  durbinwatson: A(['Durbin, J.', 'Watson, G. S.'], 1950, 'Testing for serial correlation in least squares regression: I', 'Biometrika', '37', '3–4', '409–428', '10.1093/biomet/37.3-4.409'),
  ramsey: A(['Ramsey, J. B.'], 1969, 'Tests for specification errors in classical linear least-squares regression analysis', 'Journal of the Royal Statistical Society: Series B (Methodological)', '31', '2', '350–371', '10.1111/j.2517-6161.1969.tb00796.x'),
  belsley: L(['Belsley, D. A.', 'Kuh, E.', 'Welsch, R. E.'], 1980, 'Regression diagnostics: Identifying influential data and sources of collinearity', 'Wiley', { doi: '10.1002/0471725153' }),
  cook: A(['Cook, R. D.'], 1977, 'Detection of influential observation in linear regression', 'Technometrics', '19', '1', '15–18', '10.1080/00401706.1977.10489493'),
  englegranger: A(['Engle, R. F.', 'Granger, C. W. J.'], 1987, 'Co-integration and error correction: Representation, estimation, and testing', 'Econometrica', '55', '2', '251–276', '10.2307/1913236'),
  grangernewbold: A(['Granger, C. W. J.', 'Newbold, P.'], 1974, 'Spurious regressions in econometrics', 'Journal of Econometrics', '2', '2', '111–120', '10.1016/0304-4076(74)90034-7'),
  plobergerkramer: A(['Ploberger, W.', 'Krämer, W.'], 1992, 'The CUSUM test with OLS residuals', 'Econometrica', '60', '2', '271–285', '10.2307/2951597'),
  chow: A(['Chow, G. C.'], 1960, 'Tests of equality between sets of coefficients in two linear regressions', 'Econometrica', '28', '3', '591–605', '10.2307/1910133'),
  dickeyfuller: A(['Dickey, D. A.', 'Fuller, W. A.'], 1979, 'Distribution of the estimators for autoregressive time series with a unit root', 'Journal of the American Statistical Association', '74', '366a', '427–431', '10.1080/01621459.1979.10482531'),
  kpss: A(['Kwiatkowski, D.', 'Phillips, P. C. B.', 'Schmidt, P.', 'Shin, Y.'], 1992, 'Testing the null hypothesis of stationarity against the alternative of a unit root', 'Journal of Econometrics', '54', '1–3', '159–178', '10.1016/0304-4076(92)90104-Y'),
  zivotandrews: A(['Zivot, E.', 'Andrews, D. W. K.'], 1992, 'Further evidence on the great crash, the oil-price shock, and the unit-root hypothesis', 'Journal of Business & Economic Statistics', '10', '3', '251–270', '10.1080/07350015.1992.10509904'),
  boxjenkins: L(['Box, G. E. P.', 'Jenkins, G. M.'], 1970, 'Time series analysis: Forecasting and control', 'Holden-Day'),
  akaike: A(['Akaike, H.'], 1974, 'A new look at the statistical model identification', 'IEEE Transactions on Automatic Control', '19', '6', '716–723', '10.1109/TAC.1974.1100705'),
  schwarz: A(['Schwarz, G.'], 1978, 'Estimating the dimension of a model', 'The Annals of Statistics', '6', '2', '461–464', '10.1214/aos/1176344136'),
  ljungbox: A(['Ljung, G. M.', 'Box, G. E. P.'], 1978, 'On a measure of lack of fit in time series models', 'Biometrika', '65', '2', '297–303', '10.1093/biomet/65.2.297'),
  sims: A(['Sims, C. A.'], 1980, 'Macroeconomics and reality', 'Econometrica', '48', '1', '1–48', '10.2307/1912017'),
  granger: A(['Granger, C. W. J.'], 1969, 'Investigating causal relations by econometric models and cross-spectral methods', 'Econometrica', '37', '3', '424–438', '10.2307/1912791'),
  lutkepohl: L(['Lütkepohl, H.'], 2005, 'New introduction to multiple time series analysis', 'Springer', { doi: '10.1007/978-3-540-27752-1' }),
  hodrickprescott: A(['Hodrick, R. J.', 'Prescott, E. C.'], 1997, 'Postwar U.S. business cycles: An empirical investigation', 'Journal of Money, Credit and Banking', '29', '1', '1–16', '10.2307/2953682'),
  // manuais de referência
  gujarati: L(['Gujarati, D. N.', 'Porter, D. C.'], 2009, 'Basic econometrics', 'McGraw-Hill/Irwin', { edicao: '5.ª ed.' }),
  pindyck: L(['Pindyck, R. S.', 'Rubinfeld, D. L.'], 1998, 'Econometric models and economic forecasts', 'Irwin/McGraw-Hill', { edicao: '4.ª ed.' }),
  hyndmanathanasopoulos: L(['Hyndman, R. J.', 'Athanasopoulos, G.'], 2021, 'Forecasting: Principles and practice', 'OTexts', { edicao: '3.ª ed.', url: 'https://otexts.com/fpp3/' }),
  // previsão
  brown: L(['Brown, R. G.'], 1959, 'Statistical forecasting for inventory control', 'McGraw-Hill'),
  holt: A(['Holt, C. C.'], 2004, 'Forecasting seasonals and trends by exponentially weighted moving averages', 'International Journal of Forecasting', '20', '1', '5–10', '10.1016/j.ijforecast.2003.09.015'),
  winters: A(['Winters, P. R.'], 1960, 'Forecasting sales by exponentially weighted moving averages', 'Management Science', '6', '3', '324–342', '10.1287/mnsc.6.3.324'),
  gardnermckenzie: A(['Gardner, E. S., Jr.', 'McKenzie, E.'], 1985, 'Forecasting trends in time series', 'Management Science', '31', '10', '1237–1246', '10.1287/mnsc.31.10.1237'),
  hyndmanets: A(['Hyndman, R. J.', 'Koehler, A. B.', 'Snyder, R. D.', 'Grose, S.'], 2002, 'A state space framework for automatic forecasting using exponential smoothing methods', 'International Journal of Forecasting', '18', '3', '439–454', '10.1016/S0169-2070(01)00110-8'),
  hurvichtsai: A(['Hurvich, C. M.', 'Tsai, C.-L.'], 1989, 'Regression and time series model selection in small samples', 'Biometrika', '76', '2', '297–307', '10.1093/biomet/76.2.297'),
  hyndmankoehler: A(['Hyndman, R. J.', 'Koehler, A. B.'], 2006, 'Another look at measures of forecast accuracy', 'International Journal of Forecasting', '22', '4', '679–688', '10.1016/j.ijforecast.2006.03.001'),
  theta: A(['Assimakopoulos, V.', 'Nikolopoulos, K.'], 2000, 'The theta model: A decomposition approach to forecasting', 'International Journal of Forecasting', '16', '4', '521–530', '10.1016/S0169-2070(00)00066-2'),
  hyndmanbillah: A(['Hyndman, R. J.', 'Billah, B.'], 2003, 'Unmasking the Theta method', 'International Journal of Forecasting', '19', '2', '287–290', '10.1016/S0169-2070(01)00143-1'),
  batesgranger: A(['Bates, J. M.', 'Granger, C. W. J.'], 1969, 'The combination of forecasts', 'Operational Research Quarterly', '20', '4', '451–468'),
  // cointegração e causalidade
  johansen88: A(['Johansen, S.'], 1988, 'Statistical analysis of cointegration vectors', 'Journal of Economic Dynamics and Control', '12', '2–3', '231–254', '10.1016/0165-1889(88)90041-3'),
  johansen91: A(['Johansen, S.'], 1991, 'Estimation and hypothesis testing of cointegration vectors in Gaussian vector autoregressive models', 'Econometrica', '59', '6', '1551–1580', '10.2307/2938278'),
  todayamamoto: A(['Toda, H. Y.', 'Yamamoto, T.'], 1995, 'Statistical inference in vector autoregressions with possibly integrated processes', 'Journal of Econometrics', '66', '1–2', '225–250', '10.1016/0304-4076(94)01616-8'),
  simsstockwatson: A(['Sims, C. A.', 'Stock, J. H.', 'Watson, M. W.'], 1990, 'Inference in linear time series models with some unit roots', 'Econometrica', '58', '1', '113–144', '10.2307/2938337'),
  // volatilidade
  engle: A(['Engle, R. F.'], 1982, 'Autoregressive conditional heteroscedasticity with estimates of the variance of United Kingdom inflation', 'Econometrica', '50', '4', '987–1007', '10.2307/1912773'),
  bollerslev: A(['Bollerslev, T.'], 1986, 'Generalized autoregressive conditional heteroskedasticity', 'Journal of Econometrics', '31', '3', '307–327', '10.1016/0304-4076(86)90063-1'),
  gjr: A(['Glosten, L. R.', 'Jagannathan, R.', 'Runkle, D. E.'], 1993, 'On the relation between the expected value and the volatility of the nominal excess return on stocks', 'The Journal of Finance', '48', '5', '1779–1801', '10.1111/j.1540-6261.1993.tb05128.x'),
  bollerslevwooldridge: A(['Bollerslev, T.', 'Wooldridge, J. M.'], 1992, 'Quasi-maximum likelihood estimation and inference in dynamic models with time-varying covariances', 'Econometric Reviews', '11', '2', '143–172', '10.1080/07474939208800229'),
  // escolha binária
  mcfadden: { autores: ['McFadden, D.'], ano: 1974, titulo: 'Conditional logit analysis of qualitative choice behavior', tipo: 'capitulo', editores: 'P. Zarembka', livro: 'Frontiers in econometrics', paginas: '105–142', editora: 'Academic Press' },
  amemiya: A(['Amemiya, T.'], 1981, 'Qualitative response models: A survey', 'Journal of Economic Literature', '19', '4', '1483–1536'),
  hosmerlemeshow: A(['Hosmer, D. W.', 'Lemeshow, S.'], 1980, 'Goodness of fit tests for the multiple logistic regression model', 'Communications in Statistics: Theory and Methods', '9', '10', '1043–1069', '10.1080/03610928008827941'),
  hosmer: L(['Hosmer, D. W.', 'Lemeshow, S.', 'Sturdivant, R. X.'], 2013, 'Applied logistic regression', 'Wiley', { edicao: '3.ª ed.', doi: '10.1002/9781118548387' }),
  peduzzi: A(['Peduzzi, P.', 'Concato, J.', 'Kemper, E.', 'Holford, T. R.', 'Feinstein, A. R.'], 1996, 'A simulation study of the number of events per variable in logistic regression analysis', 'Journal of Clinical Epidemiology', '49', '12', '1373–1379', '10.1016/S0895-4356(96)00236-3'),
  // dados em painel
  hausman: A(['Hausman, J. A.'], 1978, 'Specification tests in econometrics', 'Econometrica', '46', '6', '1251–1271', '10.2307/1913827'),
  breuschpagan80: A(['Breusch, T. S.', 'Pagan, A. R.'], 1980, 'The Lagrange multiplier test and its applications to model specification in econometrics', 'The Review of Economic Studies', '47', '1', '239–253', '10.2307/2297111'),
  swamyarora: A(['Swamy, P. A. V. B.', 'Arora, S. S.'], 1972, 'The exact finite sample properties of the estimators of coefficients in the error components regression models', 'Econometrica', '40', '2', '261–275'),
  mundlak: A(['Mundlak, Y.'], 1978, 'On the pooling of time series and cross section data', 'Econometrica', '46', '1', '69–85', '10.2307/1913646'),
  baltagili: A(['Baltagi, B. H.', 'Li, Q.'], 1990, 'A Lagrange multiplier test for the error components model with incomplete panels', 'Econometric Reviews', '9', '1', '103–107'),
  pesarancd: A(['Pesaran, M. H.'], 2021, 'General diagnostic tests for cross-sectional dependence in panels', 'Empirical Economics', '60', '1', '13–50'),
  wooldridge: L(['Wooldridge, J. M.'], 2010, 'Econometric analysis of cross section and panel data', 'MIT Press', { edicao: '2.ª ed.' }),
  baltagi: L(['Baltagi, B. H.'], 2021, 'Econometric analysis of panel data', 'Springer', { edicao: '6.ª ed.' }),
  // ARDL e NARDL
  pesaranshin: { autores: ['Pesaran, M. H.', 'Shin, Y.'], ano: 1999, titulo: 'An autoregressive distributed-lag modelling approach to cointegration analysis', tipo: 'capitulo', editores: 'S. Strøm', livro: 'Econometrics and economic theory in the 20th century: The Ragnar Frisch centennial symposium', paginas: '371–413', editora: 'Cambridge University Press' },
  pesaranshinsmith: A(['Pesaran, M. H.', 'Shin, Y.', 'Smith, R. J.'], 2001, 'Bounds testing approaches to the analysis of level relationships', 'Journal of Applied Econometrics', '16', '3', '289–326', '10.1002/jae.616'),
  shinyu: { autores: ['Shin, Y.', 'Yu, B.', 'Greenwood-Nimmo, M.'], ano: 2014, titulo: 'Modelling asymmetric cointegration and dynamic multipliers in a nonlinear ARDL framework', tipo: 'capitulo', editores: 'R. C. Sickles & W. C. Horrace', livro: 'Festschrift in honor of Peter Schmidt: Econometric methods and applications', paginas: '281–314', editora: 'Springer', doi: '10.1007/978-1-4899-8008-3_9' },
  narayan: A(['Narayan, P. K.'], 2005, 'The saving and investment nexus for China: Evidence from cointegration tests', 'Applied Economics', '37', '17', '1979–1990'),
  // estabilidade e quebras estruturais
  browndurbinevans: A(['Brown, R. L.', 'Durbin, J.', 'Evans, J. M.'], 1975, 'Techniques for testing the constancy of regression relationships over time', 'Journal of the Royal Statistical Society: Series B (Methodological)', '37', '2', '149–192', '10.1111/j.2517-6161.1975.tb01532.x'),
  quandt: A(['Quandt, R. E.'], 1960, 'Tests of the hypothesis that a linear regression system obeys two separate regimes', 'Journal of the American Statistical Association', '55', '290', '324–330'),
  andrews93: A(['Andrews, D. W. K.'], 1993, 'Tests for parameter instability and structural change with unknown change point', 'Econometrica', '61', '4', '821–856', '10.2307/2951764'),
  baiperron98: A(['Bai, J.', 'Perron, P.'], 1998, 'Estimating and testing linear models with multiple structural changes', 'Econometrica', '66', '1', '47–78', '10.2307/2998540'),
  baiperron03: A(['Bai, J.', 'Perron, P.'], 2003, 'Computation and analysis of multiple structural change models', 'Journal of Applied Econometrics', '18', '1', '1–22', '10.1002/jae.659'),
  liuwuzidek: A(['Liu, J.', 'Wu, S.', 'Zidek, J. V.'], 1997, 'On segmented multivariate regression', 'Statistica Sinica', '7', '2', '497–525'),
  // tendência e ciclo
  ravnuhlig: A(['Ravn, M. O.', 'Uhlig, H.'], 2002, 'On adjusting the Hodrick-Prescott filter for the frequency of observations', 'The Review of Economics and Statistics', '84', '2', '371–376', '10.1162/003465302317411604'),
  hamilton18: A(['Hamilton, J. D.'], 2018, 'Why you should never use the Hodrick-Prescott filter', 'The Review of Economics and Statistics', '100', '5', '831–843', '10.1162/rest_a_00706'),
  // componentes principais e agrupamentos
  pearson1901: A(['Pearson, K.'], 1901, 'On lines and planes of closest fit to systems of points in space', 'The London, Edinburgh, and Dublin Philosophical Magazine and Journal of Science', '2', '11', '559–572', '10.1080/14786440109462720'),
  hotelling: A(['Hotelling, H.'], 1933, 'Analysis of a complex of statistical variables into principal components', 'Journal of Educational Psychology', '24', '6', '417–441', '10.1037/h0071325'),
  kaiser60: A(['Kaiser, H. F.'], 1960, 'The application of electronic computers to factor analysis', 'Educational and Psychological Measurement', '20', '1', '141–151', '10.1177/001316446002000116'),
  kaiser74: A(['Kaiser, H. F.'], 1974, 'An index of factorial simplicity', 'Psychometrika', '39', '1', '31–36', '10.1007/BF02291575'),
  bartlett50: A(['Bartlett, M. S.'], 1950, 'Tests of significance in factor analysis', 'British Journal of Statistical Psychology', '3', '2', '77–85'),
  jolliffe: L(['Jolliffe, I. T.'], 2002, 'Principal component analysis', 'Springer', { edicao: '2.ª ed.' }),
  macqueen: { autores: ['MacQueen, J.'], ano: 1967, titulo: 'Some methods for classification and analysis of multivariate observations', tipo: 'capitulo', editores: 'L. M. Le Cam & J. Neyman', livro: 'Proceedings of the Fifth Berkeley Symposium on Mathematical Statistics and Probability', volume: '1', paginas: '281–297', editora: 'University of California Press' },
  lloyd: A(['Lloyd, S. P.'], 1982, 'Least squares quantization in PCM', 'IEEE Transactions on Information Theory', '28', '2', '129–137', '10.1109/TIT.1982.1056489'),
  arthurvassilvitskii: { autores: ['Arthur, D.', 'Vassilvitskii, S.'], ano: 2007, titulo: 'k-means++: The advantages of careful seeding', tipo: 'capitulo', livro: 'Proceedings of the Eighteenth Annual ACM-SIAM Symposium on Discrete Algorithms', paginas: '1027–1035', editora: 'Society for Industrial and Applied Mathematics' },
  rousseeuw: A(['Rousseeuw, P. J.'], 1987, 'Silhouettes: A graphical aid to the interpretation and validation of cluster analysis', 'Journal of Computational and Applied Mathematics', '20', null, '53–65', '10.1016/0377-0427(87)90125-7'),
  kaufmanrousseeuw: L(['Kaufman, L.', 'Rousseeuw, P. J.'], 1990, 'Finding groups in data: An introduction to cluster analysis', 'Wiley'),
};

// Métodos usados num resultado: frases nominais com artigo, para a secção de métodos do relatório
// («A regressão recorre ao método…, aos testes…»), e as referências de cada uma.
export const SUJEITO = {
  descrever: 'A estatística descritiva recorre', inferencia: 'Os testes de hipóteses recorrem', raiz: 'A análise da estacionaridade recorre',
  mqo: 'A regressão recorre', arima: 'A modelação univariada recorre', var: 'A modelação multivariada recorre',
  medias_moveis: 'A previsão por médias móveis recorre', alisamento: 'O alisamento exponencial recorre', comparar: 'A comparação de métodos de previsão recorre',
  vec: 'A análise de cointegração recorre', arch: 'A modelação da volatilidade recorre', binario: 'A modelação da probabilidade do evento recorre',
  painel: 'A estimação com dados em painel recorre', ardl: 'A análise da relação de longo prazo pelo modelo ARDL recorre',
  quebras: 'A análise da estabilidade recorre', ciclo: 'A decomposição em tendência e ciclo recorre',
  acp: 'A análise de componentes principais recorre', agrupamentos: 'A análise de agrupamentos recorre',
};
export const ORDEM_TIPOS = ['descrever', 'inferencia', 'acp', 'agrupamentos', 'ciclo', 'raiz', 'quebras', 'mqo', 'painel', 'binario', 'medias_moveis', 'alisamento',
  'arima', 'comparar', 'var', 'vec', 'ardl', 'arch'];

export function metodosDoResultado(r) {
  const e = r.especificacao || {};
  const f = r.factos || {};
  const usa = [];
  if (r.tipo === 'descrever') {
    usa.push(['a regra de Tukey para identificar valores atípicos', ['tukeyeda']],
      ['os testes de normalidade de Shapiro-Wilk e de Jarque-Bera', ['shapiro', 'jarquebera']]);
    if ((e.variaveis || []).length > 1) usa.push(['as correlações de Pearson, de Spearman e de Kendall', ['spearman', 'kendall']]);
  } else if (r.tipo === 'inferencia') {
    const t = e.teste;
    if (t === 'media') usa.push(['o teste t de Student para uma amostra e o teste de Wilcoxon', ['student', 'wilcoxon']], ['o d de Cohen como medida da dimensão do efeito', ['cohen']]);
    if (t === 'periodos' || t === 'duas_variaveis') {
      usa.push(e.emparelhado ? ['o teste t para amostras emparelhadas e o teste de Wilcoxon', ['student', 'wilcoxon']]
        : ['os testes t de Welch e de Student, o teste de Mann-Whitney e o teste de Levene na versão de Brown e Forsythe', ['welch', 'student', 'mannwhitney', 'brownforsythe']]);
      usa.push(['o d de Cohen como medida da dimensão do efeito', ['cohen']]);
    }
    if (t === 'anova') usa.push(['a análise da variância, a ANOVA de Welch, o teste de Kruskal-Wallis e as comparações múltiplas de Tukey', ['welch', 'kruskal', 'tukeyhsd', 'brownforsythe']]);
    if (t === 'correlacao') usa.push(['as correlações de Pearson, de Spearman e de Kendall', ['spearman', 'kendall']]);
    if (t === 'normalidade') usa.push(['os testes de normalidade de Shapiro-Wilk, Jarque-Bera, D’Agostino e Pearson, Lilliefors e Anderson-Darling', ['shapiro', 'jarquebera', 'dagostino', 'lilliefors', 'anderson']]);
    if (t === 'quiquadrado') usa.push(['o teste do qui-quadrado de independência, com o V de Cramér', ['pearson', 'cramer']]);
  } else if (r.tipo === 'mqo') {
    usa.push([e.erros === 'HAC' ? 'o método dos mínimos quadrados ordinários, com erros-padrão HAC de Newey e West'
      : e.erros === 'HC1' ? 'o método dos mínimos quadrados ordinários, com erros-padrão robustos de White'
        : e.erros === 'cluster' ? 'o método dos mínimos quadrados ordinários, com erros-padrão agrupados por unidade' : 'o método dos mínimos quadrados ordinários',
    e.erros === 'HAC' ? ['neweywest'] : e.erros === 'HC1' ? ['white'] : e.erros === 'cluster' ? ['cameronmiller'] : []]);
    const temporal = f.bg !== undefined || f['diag.durbin_watson'] !== undefined;
    usa.push(temporal
      ? ['os testes de diagnóstico de Breusch-Pagan, Breusch-Godfrey, Durbin-Watson, Jarque-Bera e RESET de Ramsey', ['breuschpagan', 'breusch', 'godfrey', 'durbinwatson', 'jarquebera', 'ramsey']]
      : ['os testes de diagnóstico de Breusch-Pagan, Jarque-Bera e RESET de Ramsey', ['breuschpagan', 'jarquebera', 'ramsey']],
    ['a distância de Cook, para as observações influentes, e os factores de inflação da variância, para a colinearidade', ['cook', 'belsley']]);
    if (f.coint_p !== undefined) usa.push(['o teste de cointegração de Engle e Granger, para afastar o risco de regressão espúria', ['englegranger', 'grangernewbold']]);
    if (f.cusum_p !== undefined) usa.push(['o teste CUSUM de estabilidade dos coeficientes', ['plobergerkramer']]);
    if (f.chow_p !== undefined) usa.push(['o teste de Chow de quebra estrutural', ['chow']]);
  } else if (r.tipo === 'raiz') {
    usa.push(['os testes de raiz unitária ADF e KPSS', ['dickeyfuller', 'kpss']]);
    if (f.za_p !== undefined) usa.push(['o teste de Zivot e Andrews, que admite uma quebra estrutural', ['zivotandrews']]);
  } else if (r.tipo === 'arima') {
    usa.push(['um modelo ARIMA, com a ordem escolhida pelo critério de informação de Akaike', ['boxjenkins', 'akaike']],
      ['o teste de Ljung-Box para a autocorrelação dos resíduos', ['ljungbox']]);
  } else if (r.tipo === 'var') {
    usa.push(['um modelo VAR, com os desfasamentos escolhidos por critérios de informação', ['sims', 'lutkepohl', 'akaike', 'schwarz']],
      ['a causalidade de Granger, as funções impulso-resposta e a decomposição da variância', ['granger']]);
    if (Object.keys(f).some((k) => k.startsWith('granger_ty_p.'))) usa.push(['o procedimento de Toda e Yamamoto, que torna os testes de causalidade válidos com variáveis integradas', ['todayamamoto', 'simsstockwatson']]);
  } else if (r.tipo === 'medias_moveis') {
    usa.push(['a previsão por médias móveis, com a janela escolhida pelo menor erro de previsão a um passo e intervalos construídos com os erros passados', ['pindyck', 'hyndmanathanasopoulos']]);
  } else if (r.tipo === 'alisamento') {
    const ets = String(e.ets || '');
    const chaves = ['brown', 'holt'];
    if (/,A[d]?,[AM]\)/.test(ets) || /M\)$/.test(ets)) chaves.push('winters');
    if (/Ad/.test(ets)) chaves.push('gardnermckenzie');
    usa.push(['o alisamento exponencial (simples, de Holt e de Holt-Winters), na formulação de espaço de estados, que dá intervalos de previsão', [...chaves, 'hyndmanets']]);
    if (e.automatico) usa.push(['o critério de informação de Akaike corrigido para amostras pequenas, na escolha do método', ['hurvichtsai']]);
  } else if (r.tipo === 'comparar') {
    usa.push(['a comparação de métodos numa amostra de teste, com a raiz do erro quadrático médio e o erro absoluto escalado (MASE)', ['hyndmankoehler']],
      ['os métodos de referência, o alisamento exponencial, o ARIMA e o método Theta', ['hyndmanathanasopoulos', 'boxjenkins', 'theta', 'hyndmanbillah']]);
  } else if (r.tipo === 'vec') {
    usa.push(['o teste de cointegração de Johansen, pelo traço e pelo máximo valor próprio', ['johansen88', 'johansen91']]);
    if ((e.rank || 0) > 0) usa.push(['o modelo vectorial de correcção do erro, com a relação de longo prazo e a velocidade de ajustamento', ['englegranger', 'johansen91', 'lutkepohl']],
      ['a causalidade de Granger no modelo de correcção do erro', ['granger']]);
  } else if (r.tipo === 'arch') {
    const m = e.modelo;
    usa.push([m === 'arch' ? 'um modelo ARCH' : m === 'gjr' ? 'um modelo GJR-GARCH, que admite efeitos assimétricos dos choques' : 'um modelo GARCH(1,1)',
      m === 'arch' ? ['engle'] : m === 'gjr' ? ['engle', 'bollerslev', 'gjr'] : ['engle', 'bollerslev']],
    ['a estimação por quase máxima verosimilhança, com erros-padrão robustos', ['bollerslevwooldridge']],
    ['o teste ARCH-LM de Engle e o teste de Ljung-Box aos resíduos padronizados', ['engle', 'ljungbox']]);
  } else if (r.tipo === 'binario') {
    usa.push([e.modelo === 'probit' ? 'um modelo probit, estimado por máxima verosimilhança, com efeitos marginais médios' : 'um modelo logit (regressão logística), estimado por máxima verosimilhança, com rácios de chances e efeitos marginais médios',
      ['mcfadden', 'amemiya']],
    ['o teste de Hosmer e Lemeshow e a área sob a curva ROC, para a qualidade do ajustamento', ['hosmerlemeshow', 'hosmer']]);
  } else if (r.tipo === 'painel') {
    usa.push(['o MQO agrupado e os modelos de efeitos fixos e de efeitos aleatórios, estes pelo método de Swamy e Arora', ['baltagi', 'swamyarora']],
      ['os testes F de efeitos fixos, LM de Breusch e Pagan, na versão de Baltagi e Li, e de Hausman, também na versão robusta de Mundlak', ['breuschpagan80', 'baltagili', 'hausman', 'mundlak']]);
    if (e.erros === 'cluster') usa.push(['erros-padrão agrupados por unidade', ['cameronmiller']]);
    usa.push(['o teste de autocorrelação de Wooldridge e o teste CD de Pesaran para a dependência entre unidades', ['wooldridge', 'pesarancd']]);
  } else if (r.tipo === 'ardl') {
    usa.push(['o modelo autorregressivo com desfasamentos distribuídos (ARDL), com os desfasamentos escolhidos por critérios de informação', ['pesaranshin', e.criterio === 'bic' ? 'schwarz' : 'akaike']],
      ['o teste dos limites de Pesaran, Shin e Smith para a existência de uma relação de longo prazo', ['pesaranshinsmith']]);
    if ((e.assimetricas || []).length) usa.push(['o ARDL não linear (NARDL), com as subidas e as descidas separadas e testes de Wald de simetria', ['shinyu']]);
    usa.push(['os testes CUSUM e CUSUM dos quadrados para a estabilidade dos coeficientes', ['browndurbinevans']]);
  } else if (r.tipo === 'quebras') {
    if (e.data) usa.push(['o teste de Chow numa data escolhida', ['chow']]);
    usa.push(['o teste sup-F de Quandt e Andrews para uma quebra em data desconhecida', ['quandt', 'andrews93']],
      ['o procedimento de Bai e Perron para datar várias quebras, com o número escolhido por critérios de informação', ['baiperron98', 'baiperron03', 'liuwuzidek']],
      ['os testes CUSUM e CUSUM dos quadrados', ['browndurbinevans']]);
  } else if (r.tipo === 'ciclo') {
    usa.push(['o filtro de Hodrick e Prescott, com o parâmetro de suavização adequado à frequência dos dados', ['hodrickprescott', 'ravnuhlig']]);
    if (e.metodo !== 'hp') usa.push(['o filtro de regressão de Hamilton', ['hamilton18']]);
  } else if (r.tipo === 'acp') {
    usa.push(['a análise de componentes principais da matriz de correlações, com o critério de Kaiser para o número de componentes', ['pearson1901', 'hotelling', 'kaiser60', 'jolliffe']],
      ['a medida de adequação KMO e o teste de esfericidade de Bartlett', ['kaiser74', 'bartlett50']]);
  } else if (r.tipo === 'agrupamentos') {
    usa.push(['o algoritmo das k-médias, com partida pelo método k-médias++', ['macqueen', 'lloyd', 'arthurvassilvitskii']],
      ['a silhueta média, na escolha do número de grupos', ['rousseeuw', 'kaufmanrousseeuw']]);
  }
  return usa;
}

// «a» + artigo: à, ao, às, aos, a um, a uma.
export function aArtigo(frase) {
  const m = /^(a|o|as|os|um|uma)\s/.exec(frase);
  if (!m) return `a ${frase}`;
  const c = { a: 'à', o: 'ao', as: 'às', os: 'aos', um: 'a um', uma: 'a uma' }[m[1]];
  return `${c} ${frase.slice(m[0].length)}`;
}

// Referências dos dados de cada conjunto do catálogo.
const D = (autores, ano, titulo, descricao, extra = {}) => ({ autores, ano, titulo, tipo: 'dados', descricao, ...extra });
const INE = D(['Instituto Nacional de Estatística de Angola'], null, 'Contas nacionais, quadros 1 a 8', 'Conjunto de dados não publicado, cedido à Data Kapital');
const QUADROS = 'Quadros estatísticos em folha de cálculo';
const INE_ = (titulo) => D(['Instituto Nacional de Estatística de Angola'], null, titulo, QUADROS);
const BNA_ = (titulo) => D(['Banco Nacional de Angola'], null, titulo, QUADROS);
const EIA_BRENT = D(['U.S. Energy Information Administration'], null, 'Europe Brent spot price FOB', 'Série mensal, obtida através de github.com/datasets/oil-prices', { obtido: 'Obtido em Dezembro de 2026.' });
const IPCN = INE_('Índice de preços no consumidor nacional: variação mensal, acumulada e homóloga por província');
const PIB_PROV = INE_('Produto interno bruto por província, 2015–2025');
const RGPH = INE_('Recenseamento Geral da População e Habitação 2024: quadros anexos dos resultados definitivos');
const RGPH_S = INE_('Recenseamento Geral da População e Habitação 2024: quadros anexos do relatório síntese');
export const DADOS = {
  'angola-pib-anual': [INE], 'angola-pib-trimestral': [INE, D(['U.S. Energy Information Administration'], null, 'Europe Brent spot price FOB', 'Série mensal, obtida através de github.com/datasets/oil-prices', { obtido: 'Obtido em Dezembro de 2026.' })],
  'angola-crescimento-actividade': [INE], 'angola-estrutura-pib': [INE], 'angola-crescimento-trimestral': [INE],
  'angola-indicadores': [
    D(['Banco Mundial'], null, 'World development indicators', 'Conjunto de dados', { obtido: 'Obtido em Dezembro de 2026.', url: 'https://databank.worldbank.org/source/world-development-indicators' }),
    D(['Fundo Monetário Internacional'], null, 'Regional economic outlook: Sub-Saharan Africa', 'Séries de Angola, obtidas através do FRED, Federal Reserve Bank of St. Louis', { obtido: 'Obtido em Dezembro de 2026.', url: 'https://fred.stlouisfed.org/' }),
    { autores: ['Feenstra, R. C.', 'Inklaar, R.', 'Timmer, M. P.'], ano: 2015, titulo: 'The next generation of the Penn World Table', tipo: 'artigo', revista: 'American Economic Review', volume: '105', numero: '10', paginas: '3150–3182', doi: '10.1257/aer.20130954' },
    D(['U.S. Energy Information Administration'], null, 'Europe Brent spot price FOB', 'Série anual, obtida através de github.com/datasets/oil-prices', { obtido: 'Obtido em Dezembro de 2026.' }),
    D(['Our World in Data'], null, 'Energy dataset', 'Conjunto de dados; fontes: Energy Institute e Ember', { obtido: 'Obtido em Dezembro de 2026.', url: 'https://github.com/owid/energy-data' }),
  ],
  'petroleo-mensal': [D(['U.S. Energy Information Administration'], null, 'Europe Brent spot price FOB e Cushing, OK WTI spot price FOB', 'Séries mensais, obtidas através de github.com/datasets/oil-prices', { obtido: 'Obtido em Dezembro de 2026.' })],
  'banca-angola': [D(['Deloitte Angola'], '2010–2026', 'Banca em análise', 'Relatórios anuais, edições de 2010 a 2018 e de 2020 a 2026; compilação Data Kapital')],
  'macro-eua': [D(['Federal Reserve Bank of St. Louis'], null, 'Federal Reserve Economic Data (FRED)', 'Base de dados', { url: 'https://fred.stlouisfed.org/' }),
    D(['U.S. Bureau of Labor Statistics'], null, 'Séries de preços e de emprego dos Estados Unidos', 'Conjunto de dados compilado no «macrodata»')],
  'ine-pib-trimestral-real': [INE_('Contas nacionais trimestrais')],
  'ine-contas-anuais-despesa': [INE_('Contas nacionais anuais')], 'ine-contribuicoes-actividade': [INE_('Contas nacionais anuais')],
  'ine-ipc-provincias': [IPCN], 'ine-ipc-luanda-longo': [IPCN],
  'ine-pib-provincias-painel': [PIB_PROV], 'ine-pib-provincias-2025': [PIB_PROV],
  'ine-censo-2024-provincias': [RGPH], 'ine-censo-2024-municipios': [RGPH_S],
  'bna-sintese-monetaria': [BNA_('Síntese monetária')], 'bna-agregados-monetarios': [BNA_('Agregados monetários')],
  'bna-base-monetaria': [BNA_('Base monetária')], 'bna-sintese-bna': [BNA_('Síntese do Banco Nacional de Angola')],
  'bna-taxas-juro': [BNA_('Taxas de juro do banco central')], 'bna-reservas-internacionais': [BNA_('Reservas internacionais')],
  'bna-sintese-financeira': [BNA_('Síntese financeira')],
  'bna-credito-sectores-rev1': [BNA_('Crédito por sectores de actividade')], 'bna-credito-sectores-rev2': [BNA_('Crédito por sectores de actividade')],
  'bna-compra-divisas': [BNA_('Compra de divisas pelos bancos comerciais')],
  'bna-indicadores-externos': [BNA_('Principais indicadores externos, 1990–2026')],
  'bna-investimento-directo': [BNA_('Investimento directo estrangeiro por sector, 2005–2026')],
  'bna-exportacoes-petroleo-destino': [BNA_('Destino das exportações de petróleo bruto, 1998–2026')],
  'bna-divida-externa': [BNA_('Dívida externa bruta total, 2012–2026')],
  'angola-painel-monetario-mensal': [IPCN, BNA_('Agregados monetários'), BNA_('Base monetária'), BNA_('Síntese monetária'),
    BNA_('Reservas internacionais'), BNA_('Taxas de juro do banco central'), EIA_BRENT],
  longley: [A(['Longley, J. W.'], 1967, 'An appraisal of least squares programs for the electronic computer from the point of view of the user', 'Journal of the American Statistical Association', '62', '319', '819–841'),
    D(['National Institute of Standards and Technology'], null, 'StRD: Longley', 'Conjunto de dados de referência', { url: 'https://www.itl.nist.gov/div898/strd/lls/data/Longley.shtml' })],
};
