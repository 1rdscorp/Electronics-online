// Testbench: measures the LED period
`timescale 1ns/1ps
module blinker_tb;
  reg     clk = 0, rst = 1;
  wire    led;
  integer t1;

  blinker #(.HALF(4)) dut (.clk(clk), .rst(rst), .led(led));

  always #5 clk = ~clk;            // 100 MHz, runs for ever
  initial #20 rst = 0;

  initial begin
    @(posedge led) t1 = $time;
    @(posedge led);
    $display("LED period = %0d ns", $time - t1);
  end
endmodule
