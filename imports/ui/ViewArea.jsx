import React from 'react';
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import { Box, Text } from "@chakra-ui/react";

export default function HilbertCurveViewArea() {
    const options = {
        title: { text: "we managed to use Highcharts" },
        xAxis: { categories: ["A", "B", "C", "D", "E"] },
        yAxis: { title: { text: "Value" } },
        series: [{ name: "Series 1", data: [1, 3, 2, 4, 3] }],
        credits: { enabled: false },
    };

  return (
        <Box
            border="1px solid #ccc"
            height={500}
            mb={4}
            width={500}
            display="flex"
            justifyContent="center"
            alignItems="center"
            marginLeft={500}
            p={2}
        >
            <Box width="100%">
                <HighchartsReact highcharts={Highcharts} options={options} />
            </Box>
        </Box>
  );
}