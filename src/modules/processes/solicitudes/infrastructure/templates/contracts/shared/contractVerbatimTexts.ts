/**
 * INFRASTRUCTURE — Verbatim Legal Clauses for Official EPAA-AA Contracts
 *
 * SRP: Keeps the exact legal wording from `docs/contracts/ContratoAguaPotable.doc`
 *      (`EPAA-AA-FCO-07`) and `docs/contracts/ContratoCanalizacion.doc`
 *      (`EPAA-AA-FCO-08`) cleanly decoupled from PDF layout components so
 *      regulatory/legal updates require touching only this file.
 *
 * Strict TypeScript: zero `any`.
 */

export const WATER_CONTRACT_CLAUSES = Object.freeze({
  preambleAgreement:
    'Los comparecientes en forma libre y voluntaria convienen en suscribir el presente CONTRATO DE SERVICIO DE AGUA POTABLE, al tenor de las siguientes cláusulas:',
  clause1Text:
    'La Empresa Pública de Agua Potable y Alcantarillado de Antonio Ante, se compromete a realizar los trabajos de obra para la acometida en el diámetro:',
  clause4Paragraph1:
    'La Empresa Pública de Agua Potable y Alcantarillado de Antonio Ante, es la única autorizada para realizar lo trabajos de conexión, en el caso de que el usuario facilite los materiales y accesorios, este deberá suministrar materiales de buena calidad y en base al listado proporcionado por la Dirección Técnica de la EPAA-AA.',
  clause4Paragraph2:
    'La reconexión la realizará únicamente la EPAA-AA o el personal contratado y autorizado para el efecto, una vez que el usuario haya cancelado el valor adeudado, intereses por mora y multas respectivas o cuando se haya firmado un acuerdo de pago formal con la EPAA-AA.',
  clause5Text:
    'La Empresa Pública de Agua Potable y Alcantarillado de Antonio Ante, garantizará al usuario la calidad del agua, tanto física, química como bacteriológico desde el sistema de agua potable hasta el medidor de consumo.',
  clause6Intro: 'Serán compromisos del usuario las siguientes:',
  clause6ItemsPage1: Object.freeze([
    'Cumplir las disposiciones del Reglamento de Prestación de Servicios de Agua Potable y Alcantarillado de la EPAA-AA;',
    'Pagar la factura de consumo dentro de los plazos establecidos por la EPAA-AA;',
    'Realizar las conexiones de agua potable al interior del domicilio bajo su responsabilidad, de tal manera que no haya fugas de agua potable que ocasionen perjuicios al usuario y a la colectividad;'
  ]),
  clause6ItemsPage2: Object.freeze([
    {
      num: '4.',
      text: 'La acometida de agua potable se constituye desde la tubería matriz hasta el medidor, la acometida de alcantarillado desde la tubería matriz hasta la línea de fábrica; después del medidor y la línea de fábrica será obligación y responsabilidad del cliente, la instalación y mantenimiento de las redes internas. Las acometidas que se realicen arbitrariamente se harán responsables al dueño del predio por los daños y perjuicios que ocasionen a la EPAA-AA;'
    },
    {
      num: '5.',
      text: 'En caso de no necesitar el servicio de agua potable de manera temporal o definitiva, solicitará a al EPAA-AA la suspensión del servicio público, caso contrario deberá responsabilizarse del valor total de las cartas emitidas;'
    },
    {
      num: '6.',
      text: 'Comunicar de forma inmediata cualquier inconveniente con el funcionamiento del medidor;'
    },
    {
      num: '7.',
      text: 'Previo a proceder con la transferencia de dominio del inmueble, se compromete a cancelar los valore pendientes por el consumo de agua potable; por tanto, acepta que la municipalidad y el Registro de la Propiedad se abstengan de realizar cualquier trámite de transferencia, sin contar con el certificado de encontrarse al día en el pago del servicio de agua potable,'
    },
    {
      num: '8.',
      text: 'Mantener el medidor de consumo protegido y libre de agentes externos que puedan afectar su normal funcionamiento; y,'
    },
    {
      num: '9.',
      text: 'Actualizar su información personal y/o inmueble, comunicando a la EPAA-AA sobre cualquier modificación que se produzca respecto a los registros.'
    }
  ]),
  clause7Intro: 'Serán prohibiciones del Usuario las siguientes:',
  clause7Items: Object.freeze([
    'Contratar a personas o técnicos en forma particular para manipular, revisar o alterar sellos de seguridad, afectando el normal funcionamiento del medidor;',
    'Instalar tuberías de aguas lluvias de regadío y de aguas servidas a menos de un metro de separación de la tubería de agua potable y cualquier cruce entre ellas necesitará de la aprobación de la EPAA-AA;',
    'Realizar obras que pongan en peligro el sistema de agua potable;',
    'Realizar interconexiones de la tubería de agua potable con otra tubería o depósito diferente de abastecimiento, así como también conectar directamente a máquinas de vapor, caldera u otros dispositivos que puedan producir alteraciones en el régimen de funcionamiento de las instalaciones o en la calidad del agua;',
    'Facilitar por intermedio de un ramal, el servicio de agua potable a otra propiedad vecina; y,',
    'Utilizar el agua potable para riego de campos, invernaderos o huertos, terrenos u otros similares, así como también para fines de riego o industriales.'
  ]),
  clause8Intro: 'Serán sanciones para los usuarios las siguientes:',
  clause8Item1:
    'Por daños causados en los sistemas de captación, tuberías de conducción, accesorios de planta, red de distribución, válvulas de control, llaves de corte, hidrantes, bocas de fuego, motores, bombas, cajas de revisión, etc., o cualquier parte constructiva del sistema de abastecimiento de agua potable y/o alcantarillado, se cobrará a quien lo cause el valor de los daños, más una multa equivalente al 28% de la Remuneración Mensual Básica Unificada, sin perjuicio de iniciar las acciones legales para determina la responsabilidad penal a que hubiese lugar, en base a lo establecido en el Código Orgánico Integral Penal;',
  clause8Item2Part1:
    'De acuerdo con el artículo 45 del Reglamento de Prestación de Servicio de Agua Potable y Alcantarillado de la EPAA-AA, se lo hará por mensualidades vencidas, previa la medición realizada dentro de los veinte (20) primeros días de cada mes.\nEl plazo para el pago será hasta el último día del mes siguiente de la emisión de la planilla, transcurrido dicho plazo, se considerará vencida la obligación y facturará el cobro de multas e intereses respectivos de acuerdo a la tasa activa referencial publicada por el Banco Central del Ecuador y en base a las disposiciones del Código tributario:',
  clause8Item2Bullets: Object.freeze([
    'Primer mes vencido: USD. 5.00 (CINCO 00/100 DÓLARES AMERICANOS);',
    'Segundo mes vencido: USD. 7.00 (SIETE 00/100 DÓLARES AMERICANOS); y,',
    'Tercer mes vencido: USD. 10.00 (DIEZ 00/100 DÓLARES AMERICANOS).'
  ]),
  clause8Item2Part2:
    'Más el interés anual correspondiente al máximo convencional permitido por la Ley, desde la fecha de exigibilidad de la obligación hasta la fecha de pago, calculando el tipo de interés vigente en los correspondientes periodos, conforme a lo dispuesto en las tablas del Banco Central del Ecuador y a las disposiciones del Código Tributario; adicionalmente si el pago no se realiza durante dos meses consecutivos, se procederá a la suspensión del servicio, previa notificación por escrito y si no cancela dos meses o más, se suspenderá el servicio de consumo de agua potable, sin previa notificación. Una vez que se cancele todos los valores pendientes, se rehabilitará el servicio o la reconexión del mismo;',
  clause8Item3Intro:
    'Conforme lo establece el artículo 76 del Reglamento de Prestación de Servicio de Agua Potable y Alcantarillado de la EPAA-AA:',
  clause8Item3Quote1:
    '“…Se sancionará al cliente, cuando de manera fraudulenta o arbitraria se rehabilite el servicio del agua potable, luego de haber sido suspendido; la sanción será del cincuenta por ciento (50%) de un (1) salario básico unificado, se procederá a facturar todos los valores que serán reflejados en la planilla del mes siguiente.',
  clause8Item3Quote2:
    'En caso de reincidencia del cliente sobre el mismo caso se procederá con una sanción de un salario básico unificado; y si nuevamente reincide, se retirará la acometida domiciliaria, se reinstalará el servicio una vez que cancele los valores de las multas y el servicio, sin que para esto exista convenio de pago…”;',
  clause8Item4:
    'Las reparaciones de daños ocasionados en las acometidas, por negligencia del usuario, será realizadas por personal de la EPAA-AA, y se procederá a facturar el costo de materiales y mano de obra al usuario, de acuerdo al informe de la Dirección Técnica de la EPAA-AA;',
  clause8ItemsPage3: Object.freeze([
    {
      num: '5.',
      text: 'Se sancionará al cliente, cuando de manera fraudulenta o arbitraria se rehabilite el servicio del agua potable, luego de haber sido suspendido; la sanción será del cincuenta por ciento (50%) de un (1) salario básico unificado, se procederá a facturar todos los valores que serán reflejados en la planilla del mes siguiente.\nEn caso de reincidencia del cliente sobre el mismo caso se procederá con una sanción de un (1) salario básico unificado; y si nuevamente reincide, se retirará la acometida domiciliaria, se reinstalará el servicio una vez que cancele los valores de las multas e intereses, sin que para esto exista convenio de pago;'
    },
    {
      num: '6.',
      text: 'Por el daño de un medidor retiro del mismo en forma voluntaria y personal, violación del sello de seguridad o la interrupción fraudulenta de su funcionamiento deberá pagar una multa equivalente al cincuenta por ciento (50%) de la remuneración mensual básica unificada, más un valor promedio de consumo de los seis meses anteriores, previa la respectiva investigación dispuesta por la Unidad de Comercialización de la EPAA-AA, y de acuerdo al informe emitido por la misma, de reincidir se aplicará el cincuenta por ciento (50%) adicional de recargo de la multa antes establecida. Por facilidad de la lectura, seguridad o cuando se ejecuten obras en las que el medidor causaría un obstáculo, se autoriza el cambio de lugar del medidor, pero en la parte exterior o frontal de la misma propiedad, trabajos que deberán realizar la Unidad de Comercialización de la EPAA-AA, previo el pago del derecho de reubicación, costo de materiales y mano de obra, por parte del propietario, valor que será establecido por la Empresa, de acuerdo al informe técnico. En caso de que el usuario o terceros retiraren el medidor del sitio en donde se encuentre instalado, la EPAA-AA reemplazará inmediatamente el aparato a costa del usuario e impondrá la multa antes indicada y se planillará de acuerdo con lo establecido en el artículo 39 de la Ley Orgánica de Defensa al Consumidor;'
    },
    {
      num: '7.',
      text: 'Si se establece que el daño fue ocasionado intencionalmente el cliente o usuario, deberá pagar el valor del cambio del medidor más una multa establecida por la EPAA-AA de acuerdo con la gravedad de la falta; en caso de reincidencia se sancionará con una multa equivalente al doble de la anterior; y, si volviere nuevamente a reincidir se procederá al retiro de la conexión domiciliaria y se aplicará la sanción de acuerdo con el capítulo XII del presente reglamento;'
    },
    {
      num: '8.',
      text: 'El cliente brindará las facilidades necesarias al personal de la EPAA-AA, quien estará debidamente identificado para acceder al medidor. En caso de no tener acceso al medidor la EPAA-AA, procederá a realizar la notificación al propietario del bien inmueble para su traslado en un lugar visible, si en un lapso de dos (2) meses a partir de la notificación el usuario no realice el proceso correspondiente, la EPAA-AA, ejecutará los trabajos y valor que resultare de dicha actividad, que será facturado al mes siguiente de consumo de agua potable; y,'
    },
    {
      num: '9.',
      text: 'Si el medido fuere dañado intencionalmente, retirado o interrumpido de manera fraudulenta, la EPAA-AA cobrará una multa equivalente al 50% del valor del medidor, más el costo de reposición, los materiales y la mano de obra.'
    }
  ]),
  clause9Paragraphs: Object.freeze([
    'En el caso de división de un inmueble, las conexiones de agua potable y alcantarillado sanitario deberán independizarse. Por consiguiente, a los usuarios del o los inmuebles que no cuenten con el servicio, según surja de la implantación de la escritura pública de división de la propiedad, deberá solicitar la conexión respectiva. En caso de no especificarse aquella circunstancia, la reserva de servicio se presumirá afectada a aquella parte del inmueble donde se encuentre la conexión.',
    'Todo cambio en la titularidad de dominio de la propiedad inscrita en el Catastro Municipal y/o en el Registro de la Propiedad, conlleva la obligación del nuevo propietario del inmueble de comunicar la sustitución del titular de la conexión registrada como usuario de la Empresa. Para llevar a efecto el cambio de dominio del servicio de agua potable y alcantarillado se deberá llenar el formato establecido por la Empresa y adjuntar copia de la escritura pública, cédula de ciudadanía y certificado de votación, certificado de no adeudar al GAD Municipal de Antonio Ante y estar al día en sus obligaciones para con la Empresa, trámite que también lo puede solicitar el anterior propietario del inmueble, adjuntando los requisitos antes señalados.',
    'El usuario que suscriba el presente se obliga a cancelar los valores pendientes previo a realizar los trámites de transferencia de los bienes inmuebles.'
  ]),
  clause10Paragraphs: Object.freeze([
    'El usuario declara conocer y se compromete a cumplir el Reglamento de Prestación de Servicio de Agua Potable y Alcantarillado de la EPAA-AA, que se entiende incorporado al presente contrato.',
    'Además, declara aceptar cada uno de los compromisos y sanciones estipuladas en el presente contrato, autorizando a la Empresa Pública de Agua Potable y Alcantarillado de Antonio Ante a realizar las acciones necesarias para el correcto cumplimiento de cada una de las cláusulas.'
  ])
});

export const SEWER_CONTRACT_CLAUSES = Object.freeze({
  preambleAgreement:
    'Los comparecientes en forma libre y voluntaria convienen en suscribir el presente CONTRATO DE SERVICIO DE CANALIZACIÓN, al tenor de las siguientes cláusulas:',
  clause1Paragraphs: Object.freeze([
    'La Empresa Pública de Agua Potable y Alcantarillado de Antonio Ante, por intermedio de su personal realizará la obra de conexión domiciliaria del servicio de canalización, en el predio de la o el usuario.',
    'La conexión domiciliaria de alcantarillado se efectuará de acuerdo con lo dispuesto en el Reglamento de Prestación de Servicios de Agua Potable y Alcantarillado de la EPAA-AA, por lo que el usuario cancelará los valores establecidos en el artículo 33 del referido Reglamento, por derecho de conexión del alcantarillado, según el diámetro de la tubería PVC a utilizar, previo a realizar los trabajos de conexión.',
    'Los costos de acometidas son para todo tipo de calzada: tierra, empedrado, adoquín, cemento y asfalto.'
  ]),
  clause2Intro:
    'La propiedad donde se realizará la conexión domiciliaria se encuentra ubicada:',
  clause3Intro:
    'El usuario se compromete a realizar el pago de contado con los siguientes rubros:',
  clause4Text:
    'La Empresa Pública de Agua Potable y Alcantarillado de Antonio Ante, es la única autorizada para realizar los trabajos de conexión, una vez que el usuario haya cancelado los valores establecidos.',
  clause5Items: Object.freeze([
    'Cumplir las disposiciones del Reglamento de Prestación de Servicios de Agua Potable y Alcantarillado de Antonio Ante;',
    'Pagar la factura de consumo por mensualidad vencida, dentro de os plazos establecidos por la Empresa; y,',
    'Realizar las conexiones en el interior de su domicilio bajo responsabilidad, de tal manera se evita perjuicios al usuario y a la colectividad.'
  ]),
  clause6Text:
    'Se prohíbe instalar tuberías de aguas lluvias, de regadío y de aguas servidas a menos de un metro de separación de la tubería de agua potable y cualquier cruce ente ellas necesitarán de la aprobación de la Empresa Pública de Agua Potable y Alcantarillado de Antonio Ante.',
  clause7Paragraphs: Object.freeze([
    'Las reparaciones de daños ocasionados en las acometidas, por negligencia del usuario, la EPAA-AA procederá a facturar los materiales y mano de obra al usuario, conforme al informe de la Dirección Técnica de la EPAA-AA;',
    'Se procederá conforme a las sanciones establecidas en el Reglamento de Prestación de Servicios de Agua Potable y Alcantarillado de la EPAA-AA.'
  ]),
  clause8Page1Lead:
    'En caso de división de un inmueble, las conexiones de agua potable y alcantarillado sanitario deberán independizarse. Por consiguiente, a los usuarios del o los inmuebles que queden sin servicios según surja de la implantación de la escritura pública de división de la propiedad,',
  clause8Page2Paragraphs: Object.freeze([
    'deberá solicitar la conexión respectiva. En caso de no especificarse aquella circunstancia, la reserva de servicios se presumirá afectada a aquella parte del inmueble donde se encuentre la conexión.',
    'Todo cambio en la titularidad de dominio de la propiedad inscrita en el Catastro Municipal y/o en el Registro de la Propiedad, conlleva la obligación del nuevo propietario del inmueble de comunicar la sustitución del titular de la conexión registrada como usuario de la Empresa. Para llevar a efecto el cambio de dominio del servicio de agua potable y alcantarillado se deberá llenar el formato establecido por la Empresa y adjuntar copia de la escritura pública, cédula de ciudadanía y certificado de votación, certificado de no adeudar al GAD Municipal de Antonio Ante y estar al día en sus obligaciones para con la Empresa, trámite que también lo puede solicitar el anterior propietario del inmueble, adjuntando los requisitos antes señalados.',
    'El usuario que suscriba el presente se obliga a cancelar los valores pendientes previo a realizar los trámites de transferencia de los bienes inmuebles.'
  ]),
  clause9Paragraphs: Object.freeze([
    'El usuario declara conocer y se compromete a cumplir el Reglamento de Prestación de Servicio de Agua Potable y Alcantarillado de la EPAA-AA, que se entiende incorporado al presente contrato.',
    'Además, declara aceptar cada uno de los compromisos y sanciones estipuladas en el presente contrato, autorizando a la Empresa Pública de Agua Potable y Alcantarillado de Antonio Ante a realizar las acciones necesarias para el correcto cumplimiento de cada una de las cláusulas.'
  ])
});
