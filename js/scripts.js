'use strict'

/* Mapeamento DOM */

const bnt = document.querySelector('#bnt')

const def = document.querySelector('#classific')
const defb = document.querySelector('#classific-b')
const defP = document.querySelector('#classific-p')
const defGini = document.querySelector('#defGini')

const update = document.querySelector('#file-upload')

const grafBar = document.querySelector('#grafico-bar')
const grafLine = document.querySelector('#grafico-line')
const grafGini = document.querySelector('#grafico-gini')

const Cgi = document.querySelector('#gn')
const Cqi = document.querySelector('#qi')
const Ctz = document.querySelector('#tz')

const tPorc = [...document.querySelectorAll(".tPorc")]
const tQt = [...document.querySelectorAll('.tQt')]
const tTotal = document.querySelector('#tTotal')

const beford = [0, 30.1, 17.6, 12.5, 9.6, 7.9, 6.7, 5.8, 5.1, 4.6]
const distBeford = [0.301, 0.176, 0.125, 0.097, 0.079, 0.067, 0.058, 0.051, 0.046]


/*-------- Funcao de leitura do arquivo----------*/

const env = bnt.addEventListener('click', () => {

    if (update.files.length == 0 || update.files[0].type != 'text/csv') {
        Swal.fire("Erro", "Tipo de arquivo inválido, selecione um arquivo CSV!", "error")
        return
    }

    const lst = []
    Papa.parse(update.files[0], {
        download: true,
        header: false,
        complete: function (results) {
            results.data.map((data) => {
                lst.push(parseInt(data))
            })

            main(lst)
        }
    })
})

/*-----------Construcao da inteligencia da página----------*/

const main = (numbers) => {
    if (numbers.length === 0) {
        Swal.fire("Arquivo CSV Vazio!")
        return
    }

    const digitCounts = {}

    for (const num of numbers) {
        const firstDigit = num.toString()[0]

        if (!isNaN(parseInt(firstDigit))) {
            digitCounts[firstDigit] = (digitCounts[firstDigit] || 0) + 1
        }
    }

    const observedFrequencies = []

    for (let i = 1; i < 10; i++) {
        observedFrequencies[i - 1] = digitCounts[i]
    }

    let fullAmostra = 0
    observedFrequencies.map((vl) => (fullAmostra += vl))

    const observedProportions = {}
    const obsProp = {}

    for (const digit in digitCounts) {
        observedProportions[digit] = ((digitCounts[digit] / fullAmostra) * 100).toFixed(1)
        obsProp[digit] = digitCounts[digit] / fullAmostra
    }

    const observedFrec = []

    for (let i = 0; i < 9; i++) {
        observedFrec[i] = observedFrequencies[i]
    }

    const observedProp = []

    for (let i = 1; i < 10; i++) {
        observedProp[i - 1] = observedProportions[i]
    }

    /*----------------Chamadas de funcoes---------------*/

    if (Object.keys(observedProportions) < 1) {
        Swal.fire("Erro", "Arquivo fora da formatação exigida!", "error")
    } else {

        /*----------------funcoes de gráficos---------------*/

        graFuncBar(observedProportions)
        graFuncLine(observedProportions)
        graFuncGini(observedProportions)

        /*---------------- Chamadas funcoes de testes---------------*/

        let benfordLawRet = benfordLaw(obsProp)
        let quiRet = testQui(observedFrequencies, fullAmostra, distBeford)
        let tZ = testZ(observedFrequencies, fullAmostra, distBeford)
        let giniRet = giniCoefficient(observedFrequencies, observedFrequencies.length)

        /*---------------- Retornos funcoes de testes---------------*/

        const diag = "Indicadores da análise de seus dados."
        const msg = 'Para  avaliar os dados a página usa o teste de comparação entre a porcentagem esperada por Benford e a  '
            + 'porcentagem encontrada nos dados com uma margem de erro de 2%, também utiliza os métodos estatísticos Qui-quadrado, teste Z  '
            + 'e o coeficiente de Gini em conjunto com a curva de Lorenz como parâmetros auxiliares. O teste Qui-quadrado usa o valor crítico  '
            + 'de 15,51 com grau de liberdade igual a 8, dentro da margem da significância de 0.05%. O teste Z usa como parâmetro de validação '
            + 'o score de -1.96 a 1.96 para uma significância de 0.05%. Já a curva de Lorenz calculada para Benford é de 0.347 podendo variar em  '
            + 'até 5%, avalie esses parâmetros. Lembrando, esta Lei possui um caráter estimativo, portanto não possui total precisão. Para mais '
            + 'informações consulte a aba sobre.'

        if (benfordLawRet == true) {
            def.innerHTML = diag
            defb.innerHTML = 'Estes dados seguem a Lei de Benford'
            defP.innerHTML = msg

        } else {
            def.innerHTML = diag
            defb.innerHTML = 'Atenção! <br/> Estes dados possuem divergências com a Lei de Benford. <br/> Verifique o(s) dígito(s) = '
                + benfordLawRet.join(" ")
            defP.innerHTML = msg
        }

        if (defb.innerHTML == 'Estes dados seguem a Lei de Benford') {
            defb.style.backgroundColor = "#31FD40"
        }
        else {
            defb.style.backgroundColor = "#fdd835"
        }

        /*----------------Plot retornos------------------*/

        let aux = giniRet.toString()
        if (aux == 'NaN') {
            Cgi.innerHTML = ' --- '
        } else {
            Cgi.innerHTML = aux
        }

        aux = quiRet.toString()
        if (aux == 'NaN') {
            Cqi.innerHTML = ' --- '
        } else {
            Cqi.innerHTML = aux
        }

        aux = tZ.toString()
        if (aux == 'NaN') {
            Ctz.innerHTML = ' --- '
        } else {
            Ctz.innerHTML = aux
        }

        for (let i = 0; i < 9; i++) {

            aux = observedProp[i]
            if (aux == 'NaN' || aux === undefined) {
                tPorc[i].innerHTML = ' --- '
            } else {
                tPorc[i].innerHTML = observedProp[i] + '%'
            }

            aux = observedFrec[i]
            if (aux == 'NaN' || aux === undefined) {
                tQt[i].innerHTML = ' --- '
            } else {
                tQt[i].innerHTML = observedFrec[i]
            }
        }

        aux = fullAmostra.toString()
        if (aux == 'NaN') {
            tTotal.innerHTML = ' --- '
        } else {
            tTotal.innerHTML = aux
        }
    }
}

/*------------ Benford Law ----------------------*/

const benfordLaw = (observedProportions) => {

    const expectedProportions = {
        '1': 0.301,
        '2': 0.176,
        '3': 0.125,
        '4': 0.097,
        '5': 0.079,
        '6': 0.067,
        '7': 0.058,
        '8': 0.051,
        '9': 0.046,
    }

    let digitDivergente = []

    for (const digit in expectedProportions) {

        const expected = expectedProportions[digit];
        const observed = observedProportions[digit].toFixed(3)

        // Define um limite de tolerância para a comparação
        const tolerance = 0.02;

        // Verifica se a proporção observada está dentro da tolerância da proporção esperada
        if (Math.abs(expected - observed) > tolerance) {
            digitDivergente[digit] = [digit] // Não segue a Lei de Benford
        }
    }

    if (digitDivergente.length < 1) {
        return true
    }

    return digitDivergente
}

/*------------Test Qui-quadrado----------------*/

const testQui = (observedFrequencies, sampleSize, benfordDistribution) => {

    const expectedFrequencies = benfordDistribution.map(digit => digit * sampleSize);

    let chiSquare = 0;
    for (let i = 0; i < 9; i++) {
        chiSquare += Math.pow(observedFrequencies[i] - expectedFrequencies[i], 2) / expectedFrequencies[i];
    }

    return chiSquare.toFixed(2)
}

/*-----------------Teste Z---------------------------*/

function testZ(observedFrequencies, sampleSize, benfordDistribution) {

    const expectedFrequencies = benfordDistribution.map(digit => digit * sampleSize)

    let numerator = 0
    let denominator = 0

    for (let i = 0; i < 9; i++) {
        numerator += Math.pow(observedFrequencies[i] - expectedFrequencies[i], 2)
        denominator += expectedFrequencies[i]
    }

    const standardDeviation = Math.sqrt(denominator / 9)
    const zScore = numerator / Math.pow(standardDeviation, 2)

    return zScore.toFixed(2)
}

/*----------------Curva de Lorenz------------------*/

function giniCoefficient(observedFrequencies, sampleSize) {

    observedFrequencies.sort(function (a, b) {
        return a - b;
    });

    var sum = 0;
    for (var i = 0; i < sampleSize; i++) {
        sum += (i + 1) * observedFrequencies[i];
    }

    var giniSum = 0;
    for (var i = 0; i < sampleSize; i++) {
        giniSum += observedFrequencies[i];
    }

    var giniCoefficient = (sampleSize + 1 - (2 * (sum / giniSum))) / sampleSize;
    return (giniCoefficient * -1).toFixed(3);
}

/*----------------Grafico barras benford------------*/

const graFuncBar = (num) => {
    grafBar.innerText = ""

    let options = {
        chart: {
            type: 'bar',
            width: 550,
            height: 350
        },
        series: [
            {
                data: [num[1], num[2], num[3], num[4], num[5], num[6], num[7], num[8], num[9]]
            }
        ],
        xaxis: {
            categories: ['1° Dígito', '2° Dígito', '3° Dígito', '4° Dígito', '5° Dígito', '6° Dígito', '7° Dígito', '8° Dígito', '9° Dígito']
        },
        title: {
            text: 'Lei de Benford em Barras',
            align: 'center',
            margin: 10,
            offsetY: 20,
            style: {
                fontSize: '14px'
            }
        },
        plotOptions: {
            bar: {
                horizontal: false,
                dataLabels: {
                    position: 'bottom'
                }
            }
        },
        yaxis: {
            min: 0,
            max: 50
        }
    }

    var chart = new ApexCharts(grafBar, options)
    chart.render()
}

/*----------------Grafico linha benford-------------*/

const graFuncLine = (num) => {
    grafLine.innerText = ""

    let options = {
        chart: {
            width: 550,
            height: 350,
            type: 'line',
            zoom: {
                enabled: false
            }
        },
        series: [{
            data: [num[1], num[2], num[3], num[4], num[5], num[6], num[7], num[8], num[9]]
        }],
        dataLabels: {
            enabled: false
        },
        stroke: {
            curve: 'straight'
        },
        grid: {
            row: {
                colors: ['#f3f3f3', 'transparent'],
                opacity: 0.2
            },
        },
        title: {
            text: 'Lei de Benford em Linha',
            align: 'center',
            margin: 10,
            offsetY: 20,
            style: {
                fontSize: '14px'
            }
        },
        xaxis: {
            categories: ['1° Dígito', '2° Dígito', '3° Dígito', '4° Dígito', '5° Dígito', '6° Dígito', '7° Dígito', '8° Dígito', '9° Dígito']
        },
        yaxis: {
            min: 0,
            max: 50
        }
    }

    var chart = new ApexCharts(grafLine, options);
    chart.render();
}

/*----------------Grafico de Gini/Lorenz------------------*/

const graFuncGini = (num) => {
    grafGini.innerText = ""

    const options = {
        series: [
            {
                name: 'Coeficiente de Gini',
                type: 'line',
                data: [4.6, 7.5, 10.7, 13.9, 17.1, 20.3, 23.5, 26.7, 30.1]
            },
            {
                name: 'Curva de Lorenz',
                type: 'line',
                data: [num[9], num[8], num[7], num[6], num[5], num[4], num[3], num[2], num[1]]
            },
            {
                name: 'Lei de Benford',
                type: 'bar',
                data: [num[9], num[8], num[7], num[6], num[5], num[4], num[3], num[2], num[1]]
            }
        ],
        chart: {
            height: 400,
            width: 550,
            type: 'line',
            stacked: false,
            zoom: {
                enabled: false
            }
        },
        dataLabels: {
            enabled: false
        },
        stroke: {
            width: [3, 3]
        },
        grid: {
            row: {
                colors: ['#f3f3f3', 'transparent'],
                opacity: 0.2
            },
        },
        title: {
            text: 'Coeficiente de Gini e Curva de Lorenz sobre a Lei de Benford',
            align: 'center',
            margin: 10,
            offsetY: 20,
            style: {
                fontSize: '14px'
            }
        },
        xaxis: {
            categories: ['9° Dígito', '8° Dígito', '7° Dígito', '6° Dígito', '5° Dígito', '4° Dígito', '3° Dígito', '2° Dígito', '1° Dígito']
        },
        yaxis: {
            min: 0,
            max: 50
        }
    }

    let chart = new ApexCharts(grafGini, options);
    chart.render();
}

/*----------------Chamadas de graficos------------------*/

graFuncBar(beford)
graFuncLine(beford)
graFuncGini(beford)